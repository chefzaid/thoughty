import { describeContract, registerWriter } from './contract-suite';
import type { ContractUser } from './contract-client';
import { createEntry, todayIso } from './contract-fixtures';

interface Member {
  writer: { id: number; username: string };
  role: 'owner' | 'coWriter';
  status: 'invited' | 'active';
}

interface ListedEntry {
  id: number;
  user_id: number;
  author?: { id: number | null; username: string | null; you: boolean; formerMember: boolean };
}

/** Shared diaries over HTTP (ADR 0026): alice owns Family and shares it with bob; carol is in no diary. */
describeContract('shared-diaries', (context) => {
  const call: typeof context.client.call = (operation, options) => context.client.call(operation, options);
  let carol: ContractUser;
  let family: number;

  const followEachOther = async (left: ContractUser, right: ContractUser) => {
    await call('PUT /api/follows/{userId}', { as: left, params: { userId: right.id }, status: 200 });
    await call('PUT /api/follows/{userId}', { as: right, params: { userId: left.id }, status: 200 });
  };
  const members = async (as: ContractUser) =>
    ((await call('GET /api/diaries/{diaryId}/members', { as, params: { diaryId: family }, status: 200 })).body as { members: Member[] }).members;
  const familyEntries = async (as: ContractUser) =>
    ((await call('GET /api/entries', { as, query: { diaryId: String(family), limit: '50' }, status: 200 })).body as { entries: ListedEntry[] }).entries;

  beforeAll(async () => {
    const { alice, bob } = context;
    carol = await registerWriter(context.client, 'carol_shared_diaries');
    // Only writers in the feed can be followed
    for (const writer of [alice, bob, carol]) {
      await createEntry(context, writer, { text: `${writer.username} in public`, visibility: 'public' });
    }
    await followEachOther(alice, bob);
    const made = await call('POST /api/diaries', { as: alice, json: { name: 'Family', icon: '🏡' }, status: 201 });
    family = (made.body as { id: number }).id;
  });

  it('invites a mutual follower, who accepts from the invites, and refuses anyone else', async () => {
    const { alice, bob } = context;
    await call('PUT /api/diaries/{diaryId}/members/{userId}', { as: alice, params: { diaryId: family, userId: carol.id }, status: 404, code: 'USER_NOT_FOUND' });
    await call('GET /api/diaries/{diaryId}/members', { as: carol, params: { diaryId: family }, status: 404, code: 'DIARY_NOT_FOUND' });

    const invited = await call('PUT /api/diaries/{diaryId}/members/{userId}', { as: alice, params: { diaryId: family, userId: bob.id }, status: 200 });
    expect((invited.body as { members: Member[] }).members.map((member) => [member.writer.username, member.role, member.status])).toEqual([
      [alice.username, 'owner', 'active'],
      [bob.username, 'coWriter', 'invited'],
    ]);
    await call('PUT /api/diaries/{diaryId}/members/{userId}', { as: alice, params: { diaryId: family, userId: bob.id }, status: 409, code: 'SHARED_DIARY_ALREADY_MEMBER' });

    const waiting = await call('GET /api/diary-invites', { as: bob, status: 200 });
    expect((waiting.body as { invites: { diary: { id: number } }[] }).invites.map((invite) => invite.diary.id)).toEqual([family]);
    const bell = await call('GET /api/notifications', { as: bob, status: 200 });
    expect((bell.body as { notifications: { type: string; diary: { id: number } | null }[] }).notifications)
      .toContainEqual(expect.objectContaining({ type: 'diaryInvite', diary: expect.objectContaining({ id: family, name: 'Family' }) }));

    await call('POST /api/diary-invites/{diaryId}/accept', { as: carol, params: { diaryId: family }, status: 404, code: 'SHARED_DIARY_INVITE_NOT_FOUND' });
    const accepted = await call('POST /api/diary-invites/{diaryId}/accept', { as: bob, params: { diaryId: family }, status: 200 });
    expect(accepted.body).toMatchObject({ id: family, name: 'Family', owner: { id: alice.id } });
    const shared = await call('GET /api/diaries/shared', { as: bob, status: 200 });
    expect((shared.body as { id: number }[]).map((diary) => diary.id)).toEqual([family]);
    const own = await call('GET /api/diaries', { as: alice, status: 200 });
    expect((own.body as { id: number; coWriterCount: number }[]).find((diary) => diary.id === family)?.coWriterCount).toBe(1);
    await call('PUT /api/diaries/{diaryId}/members/{userId}', { as: bob, params: { diaryId: family, userId: alice.id }, status: 403, code: 'SHARED_DIARY_OWNER_ONLY' });
  });

  it('lets both write, edit and delete any entry in it, keeping each author and recording each editor', async () => {
    const { alice, bob } = context;
    const aliceEntry = await createEntry(context, alice, { text: 'Our Sunday lunch', diaryId: family });
    const bobEntry = await createEntry(context, bob, { text: 'The kids flew a kite', diaryId: family });
    await call('POST /api/entries', { as: carol, json: { text: 'Let me in', tags: [], diaryId: family }, status: 404, code: 'DIARY_NOT_FOUND' });

    expect((await familyEntries(bob)).map((entry) => [entry.id, entry.user_id, entry.author?.you])).toEqual(
      expect.arrayContaining([[aliceEntry, alice.id, false], [bobEntry, bob.id, true]]),
    );
    await call('PUT /api/entries/{id}', {
      as: bob, params: { id: aliceEntry }, json: { text: 'Our Sunday lunch, with pie', tags: [], date: todayIso(), visibility: 'private' }, status: 200,
    });
    const history = await call('GET /api/entries/{id}/history', { as: alice, params: { id: aliceEntry }, status: 200 });
    expect(history.body).toEqual([expect.objectContaining({ content: 'Our Sunday lunch', editedBy: expect.objectContaining({ id: bob.id }) })]);
    await call('PATCH /api/entries/{id}/visibility', { as: bob, params: { id: aliceEntry }, json: { visibility: 'public' }, status: 403, code: 'SHARED_DIARY_AUTHOR_ONLY' });

    // A writer outside the diary is answered as if the entry did not exist, on every entry route
    const body = { text: 'Mine now', tags: [], date: todayIso(), visibility: 'private' };
    await call('PUT /api/entries/{id}', { as: carol, params: { id: aliceEntry }, json: body, status: 404, code: 'ENTRY_NOT_FOUND' });
    await call('GET /api/entries/{id}/history', { as: carol, params: { id: aliceEntry }, status: 404, code: 'ENTRY_NOT_FOUND' });
    await call('PATCH /api/entries/{id}/favorite', { as: carol, params: { id: aliceEntry }, json: { isFavorite: true }, status: 404, code: 'ENTRY_NOT_FOUND' });
    await call('DELETE /api/entries/{id}', { as: carol, params: { id: aliceEntry }, status: 404, code: 'ENTRY_NOT_FOUND' });
    expect(await familyEntries(carol)).toEqual([]);

    await call('DELETE /api/entries/{id}', { as: bob, params: { id: aliceEntry }, status: 200 });
    const bin = await call('GET /api/recycle-bin', { as: alice, status: 200 });
    expect((bin.body as { entries: { id: number }[] }).entries.map((entry) => entry.id)).toContain(aliceEntry);
    await call('POST /api/recycle-bin/restore', { as: bob, json: { ids: [aliceEntry] }, status: 200 });
    // Nothing of bob's shows in alice's own search
    const search = await call('GET /api/entries', { as: alice, query: { search: 'kite' }, status: 200 });
    expect((search.body as { entries: unknown[] }).entries).toEqual([]);
  });

  it('removes a member at once, keeping what they wrote with the owner, and lets an invitee decline', async () => {
    const { alice, bob } = context;
    const bobEntry = (await familyEntries(bob)).find((entry) => entry.user_id === bob.id)!.id;

    const left = await call('DELETE /api/diaries/{diaryId}/members/{userId}', { as: alice, params: { diaryId: family, userId: bob.id }, status: 200 });
    expect((left.body as { members: Member[] }).members.map((member) => member.role)).toEqual(['owner']);
    await call('PUT /api/entries/{id}', {
      as: bob, params: { id: bobEntry }, json: { text: 'Back', tags: [], date: todayIso(), visibility: 'private' }, status: 404, code: 'ENTRY_NOT_FOUND',
    });
    expect((await familyEntries(alice)).find((entry) => entry.id === bobEntry)).toMatchObject({
      user_id: alice.id,
      author: { id: bob.id, formerMember: true },
    });

    await call('PUT /api/diaries/{diaryId}/members/{userId}', { as: alice, params: { diaryId: family, userId: bob.id }, status: 200 });
    await call('DELETE /api/diary-invites/{diaryId}', { as: bob, params: { diaryId: family }, status: 200 });
    await call('DELETE /api/diary-invites/{diaryId}', { as: bob, params: { diaryId: family }, status: 404, code: 'SHARED_DIARY_INVITE_NOT_FOUND' });
    expect((await members(alice)).map((member) => member.role)).toEqual(['owner']);

    await call('PUT /api/diaries/{diaryId}/members/{userId}', { as: alice, params: { diaryId: family, userId: bob.id }, status: 200 });
    await call('POST /api/diary-invites/{diaryId}/accept', { as: bob, params: { diaryId: family }, status: 200 });
    await call('DELETE /api/diaries/{diaryId}/membership', { as: bob, params: { diaryId: family }, status: 200 });
    await call('DELETE /api/diaries/{diaryId}/membership', { as: bob, params: { diaryId: family }, status: 404, code: 'DIARY_NOT_FOUND' });
    expect((await call('GET /api/diaries/shared', { as: bob, status: 200 })).body).toEqual([]);
  });
});
