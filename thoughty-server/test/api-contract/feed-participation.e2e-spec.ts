import { describeContract } from './contract-suite';
import { createEntry } from './contract-fixtures';

/** Share in the public feed (ADR 0028): on by default, and turning it off makes and keeps the writer's entries private. */
describeContract('feed-participation', (context) => {
  const call: typeof context.client.call = (operation, options) =>
    context.client.call(operation, options);
  const inFeed = async (as: typeof context.alice, entryId: number) =>
    (
      (await call('GET /api/entries/feed', { as, query: { scope: 'community' }, status: 200 })).body as {
        entries: { id: number }[];
      }
    ).entries.some((entry) => entry.id === entryId);
  const visibilityOf = async (entryId: number) =>
    (
      (await call('GET /api/entries', { as: context.alice, query: { limit: '100' }, status: 200 })).body as {
        entries: { id: number; visibility: string }[];
      }
    ).entries.find((entry) => entry.id === entryId)?.visibility;

  it('is on for a new account, and its public entries reach the feed', async () => {
    const { alice, bob } = context;
    expect((await call('GET /api/feed-participation', { as: alice, status: 200 })).body).toEqual({ enabled: true, madePrivate: 0 });
    const entryId = await createEntry(context, alice, { text: 'Out in the open', visibility: 'public' });
    expect(await inFeed(bob, entryId)).toBe(true);
  });

  it('turned off, makes public entries private, refuses new ones, and still lets the writer read and like', async () => {
    const { alice, bob } = context;
    const open = await createEntry(context, alice, { text: 'Shared before', visibility: 'public' });
    const bobsEntry = await createEntry(context, bob, { text: 'Bob shares', visibility: 'public' });
    await call('PUT /api/feed-participation', { as: alice, json: { enabled: 'no' }, status: 400, code: 'VALIDATION_FAILED' });

    const off = await call('PUT /api/feed-participation', { as: alice, json: { enabled: false }, status: 200 });
    expect(off.body).toEqual({ enabled: false, madePrivate: 2 });
    expect(await visibilityOf(open)).toBe('private');
    expect(await inFeed(bob, open)).toBe(false);

    await call('POST /api/entries', {
      as: alice,
      json: { text: 'Another', tags: [], visibility: 'public', format: 'plain' },
      status: 403,
      code: 'PUBLIC_FEED_OFF',
    });
    await call('PATCH /api/entries/{id}/visibility', {
      as: alice,
      params: { id: open },
      json: { visibility: 'public' },
      status: 403,
      code: 'PUBLIC_FEED_OFF',
    });
    await call('POST /api/diaries', { as: alice, json: { name: 'Open diary', visibility: 'public' }, status: 403, code: 'PUBLIC_FEED_OFF' });

    expect(await inFeed(alice, bobsEntry)).toBe(true);
    await call('PUT /api/entries/{entryId}/like', { as: alice, params: { entryId: bobsEntry }, status: 200 });
  });

  it('turned back on, makes nothing public again and lets the writer publish', async () => {
    const { alice } = context;
    expect((await call('PUT /api/feed-participation', { as: alice, json: { enabled: true }, status: 200 })).body).toEqual({
      enabled: true,
      madePrivate: 0,
    });
    expect((await call('GET /api/feed-participation', { as: alice, status: 200 })).body).toEqual({ enabled: true, madePrivate: 0 });
    const again = await createEntry(context, alice, { text: 'Back again', visibility: 'public' });
    expect(await visibilityOf(again)).toBe('public');
  });
});
