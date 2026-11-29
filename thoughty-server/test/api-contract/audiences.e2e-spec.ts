import { describeContract, registerWriter } from './contract-suite';
import { createEntry } from './contract-fixtures';
import type { ContractUser } from './contract-client';

describeContract('audiences', (context) => {
  const call: typeof context.client.call = (operation, options) =>
    context.client.call(operation, options);
  const SECRET = 'Only the people I chose read this';
  let carol: ContractUser;
  let dave: ContractUser;
  let familyId = 0;
  let entryId = 0;

  /** The entry as the feed shows it to the reader, or undefined when it is not there for them. */
  const inFeed = async (as: ContractUser) => {
    const response = await call('GET /api/entries/feed', { as, query: { scope: 'community' }, status: 200 });
    const entries = (response.body as { entries: { id: number; visibility: string; content: string }[] }).entries;
    const entry = entries.find((candidate) => candidate.id === entryId);
    if (!entry) expect(JSON.stringify(response.body)).not.toContain(SECRET);
    return entry;
  };
  const audience = async () =>
    (await call('GET /api/entries/{id}/audience', { as: context.alice, params: { id: entryId }, status: 200 })).body as {
      readers: { id: number }[];
      lists: { id: number; name: string }[];
      readerIds: number[];
    };

  beforeAll(async () => {
    const { alice, bob } = context;
    carol = await registerWriter(context.client, 'carol_audiences');
    dave = await registerWriter(context.client, 'dave_audiences');
    // Only a writer with an entry in the feed can be followed
    await createEntry(context, alice, { text: 'Hello, world', visibility: 'public' });
    for (const follower of [bob, carol]) {
      await call('PUT /api/follows/{userId}', { as: follower, params: { userId: alice.id }, status: 200 });
    }
  });

  it('keeps lists of approved followers only, named once whatever the case', async () => {
    const { alice, bob } = context;
    await call('POST /api/reader-lists', {
      as: alice,
      json: { name: 'Strangers', memberIds: [dave.id] },
      status: 400,
      code: 'AUDIENCE_NOT_FOLLOWER',
    });
    await call('POST /api/reader-lists', { as: alice, json: { name: ' ', memberIds: [] }, status: 400, code: 'VALIDATION_FAILED' });
    const created = await call('POST /api/reader-lists', {
      as: alice,
      json: { name: '  Family ', memberIds: [bob.id, bob.id] },
      status: 201,
    });
    familyId = (created.body as { id: number }).id;
    expect(created.body).toEqual(
      expect.objectContaining({ name: 'Family', entryCount: 0, members: [expect.objectContaining({ id: bob.id, username: bob.username })] }),
    );
    await call('POST /api/reader-lists', { as: alice, json: { name: 'FAMILY', memberIds: [] }, status: 409, code: 'READER_LIST_NAME_TAKEN' });
    // Another writer's lists are theirs alone
    expect((await call('GET /api/reader-lists', { as: bob, status: 200 })).body).toEqual({ lists: [] });
    await call('PUT /api/reader-lists/{id}', {
      as: bob,
      params: { id: familyId },
      json: { name: 'Mine', memberIds: [] },
      status: 404,
      code: 'READER_LIST_NOT_FOUND',
    });
  });

  it('shares an entry with a list, which only its members read, and tells its writer who they are', async () => {
    const { alice, bob } = context;
    const entry = { text: SECRET, tags: [], visibility: 'selected' };
    await call('POST /api/entries', { as: alice, json: entry, status: 400, code: 'AUDIENCE_REQUIRED' });
    await call('POST /api/entries', {
      as: alice,
      json: { ...entry, audience: { readerIds: [], listIds: [] } },
      status: 400,
      code: 'AUDIENCE_REQUIRED',
    });
    await call('POST /api/entries', {
      as: alice,
      json: { ...entry, audience: { readerIds: [dave.id], listIds: [] } },
      status: 400,
      code: 'AUDIENCE_NOT_FOLLOWER',
    });
    await call('POST /api/entries', {
      as: alice,
      json: { ...entry, audience: { readerIds: [], listIds: [999_999] } },
      status: 404,
      code: 'READER_LIST_NOT_FOUND',
    });
    const created = await call('POST /api/entries', {
      as: alice,
      json: { ...entry, audience: { readerIds: [], listIds: [familyId] } },
      status: 201,
    });
    entryId = (created.body as { entryId: number }).entryId;

    expect(await inFeed(bob)).toEqual(expect.objectContaining({ visibility: 'selected', content: SECRET }));
    expect(await inFeed(carol)).toBeUndefined();
    expect(await inFeed(dave)).toBeUndefined();
    expect(await audience()).toEqual({ readers: [], lists: [{ id: familyId, name: 'Family' }], readerIds: [bob.id] });
    // Readers never see who else was chosen
    await call('GET /api/entries/{id}/audience', { as: bob, params: { id: entryId }, status: 404, code: 'ENTRY_NOT_FOUND' });
    for (const as of [carol, dave]) {
      await call('GET /api/entries/{entryId}/comments', { as, params: { entryId }, status: 404, code: 'ENTRY_NOT_FOUND' });
      await call('PUT /api/entries/{entryId}/like', { as, params: { entryId }, status: 404, code: 'ENTRY_NOT_FOUND' });
    }
    await call('PUT /api/entries/{entryId}/like', { as: bob, params: { entryId }, status: 200 });
  });

  it('follows the list as it changes, and one by one, and lets the visibility switch change who reads it', async () => {
    const { alice, bob } = context;
    const updated = await call('PUT /api/reader-lists/{id}', {
      as: alice,
      params: { id: familyId },
      json: { name: 'Close family', memberIds: [bob.id, carol.id] },
      status: 200,
    });
    expect(updated.body).toEqual(expect.objectContaining({ name: 'Close family', entryCount: 1 }));
    expect(await inFeed(carol)).toEqual(expect.objectContaining({ visibility: 'selected' }));

    await call('PATCH /api/entries/{id}/visibility', {
      as: alice,
      params: { id: entryId },
      json: { visibility: 'selected', audience: { readerIds: [carol.id], listIds: [] } },
      status: 200,
    });
    expect(await audience()).toEqual(
      expect.objectContaining({ readers: [expect.objectContaining({ id: carol.id })], lists: [], readerIds: [carol.id] }),
    );
    expect(await inFeed(bob)).toBeUndefined();
  });

  it('takes a reader who unfollows away at once, and from the lists, and a deleted list away from its entries', async () => {
    const { alice, bob } = context;
    await call('DELETE /api/follows/{userId}', { as: carol, params: { userId: alice.id }, status: 200 });
    expect(await inFeed(carol)).toBeUndefined();
    await call('PUT /api/follows/{userId}', { as: carol, params: { userId: alice.id }, status: 200 });
    // Following again gives nothing back
    expect(await inFeed(carol)).toBeUndefined();
    const lists = (await call('GET /api/reader-lists', { as: alice, status: 200 })).body as {
      lists: { members: { id: number }[] }[];
    };
    expect(lists.lists[0].members.map((member) => member.id)).toEqual([bob.id]);

    await call('PATCH /api/entries/{id}/visibility', {
      as: alice,
      params: { id: entryId },
      json: { visibility: 'selected', audience: { readerIds: [], listIds: [familyId] } },
      status: 200,
    });
    expect(await inFeed(bob)).toEqual(expect.objectContaining({ visibility: 'selected' }));
    await call('DELETE /api/reader-lists/{id}', { as: bob, params: { id: familyId }, status: 404, code: 'READER_LIST_NOT_FOUND' });
    expect((await call('DELETE /api/reader-lists/{id}', { as: alice, params: { id: familyId }, status: 200 })).body).toEqual({
      success: true,
    });
    expect(await inFeed(bob)).toBeUndefined();
    expect(await audience()).toEqual({ readers: [], lists: [], readerIds: [] });

    // Made private, it keeps no readers
    await call('PATCH /api/entries/{id}/visibility', { as: alice, params: { id: entryId }, json: { visibility: 'private' }, status: 200 });
    await call('PATCH /api/entries/{id}/visibility', {
      as: alice,
      params: { id: entryId },
      json: { visibility: 'selected' },
      status: 400,
      code: 'AUDIENCE_REQUIRED',
    });
  });
});
