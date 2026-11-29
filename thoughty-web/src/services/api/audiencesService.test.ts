import { describe, expect, it, vi } from 'vitest';

import { createAudiencesService } from './audiencesService';

const ok = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } });
const refused = (code: string) =>
  new Response(JSON.stringify({ statusCode: 400, message: 'No', code }), { status: 400, headers: { 'Content-Type': 'application/json' } });

describe('audiencesService', () => {
  it('calls each route of entries shared with selected people and of the lists', async () => {
    const authFetch = vi.fn().mockImplementation(() => Promise.resolve(ok({ ok: true })));
    const service = createAudiencesService(authFetch);
    const draft = { name: 'Family', memberIds: [2] };

    await service.fetchEntryAudience(42);
    await service.setEntryVisibility(42, 'selected', { readerIds: [2], listIds: [5] });
    await service.setEntryVisibility(42, 'private');
    await service.fetchReaderLists();
    await service.createReaderList(draft);
    await service.updateReaderList(5, draft);
    await expect(service.deleteReaderList(5)).resolves.toEqual({ data: { ok: true }, error: null });

    expect(authFetch.mock.calls.map(([url, options]) => [url, options?.method])).toEqual([
      ['/api/entries/42/audience', undefined],
      ['/api/entries/42/visibility', 'PATCH'],
      ['/api/entries/42/visibility', 'PATCH'],
      ['/api/reader-lists', undefined],
      ['/api/reader-lists', 'POST'],
      ['/api/reader-lists/5', 'PUT'],
      ['/api/reader-lists/5', 'DELETE'],
    ]);
    expect(authFetch.mock.calls[1]?.[1]?.body).toBe(JSON.stringify({ visibility: 'selected', audience: { readerIds: [2], listIds: [5] } }));
    expect(authFetch.mock.calls[2]?.[1]?.body).toBe(JSON.stringify({ visibility: 'private' }));
    expect(authFetch.mock.calls[4]?.[1]?.body).toBe(JSON.stringify(draft));
  });

  it('answers the API’s coded reason, or its own', async () => {
    const service = createAudiencesService(vi.fn().mockResolvedValue(refused('AUDIENCE_NOT_FOLLOWER')));
    await expect(service.setEntryVisibility(1, 'selected', { readerIds: [9], listIds: [] })).resolves.toEqual({
      data: null,
      error: 'apiError_AUDIENCE_NOT_FOLLOWER',
    });
    const failing = createAudiencesService(vi.fn().mockRejectedValue(new Error('offline')));
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    await expect(failing.fetchReaderLists()).resolves.toEqual({ data: null, error: 'readerListsLoadError' });
  });
});
