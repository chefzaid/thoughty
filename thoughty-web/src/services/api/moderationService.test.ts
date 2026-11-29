import { describe, expect, it, vi } from 'vitest';

import { createModerationService } from './moderationService';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

describe('moderationService', () => {
  it('reports an entry, lists the open cases and sends a decision', async () => {
    const authFetch = vi.fn().mockImplementation((url: string) => Promise.resolve(json(
      url.endsWith('/report') ? { entryId: 4, reason: 'spam', reportedAt: 'now' } : { cases: [] },
    )));
    const service = createModerationService(authFetch);

    await expect(service.report(4, { reason: 'spam', note: 'Links' })).resolves.toEqual({
      data: { entryId: 4, reason: 'spam', reportedAt: 'now' },
      error: null,
    });
    await expect(service.listCases()).resolves.toEqual({ data: { cases: [] }, error: null });
    await service.decide(4, { outcome: 'uphold', hide: 'hidden' });
    expect(authFetch.mock.calls.map(([url, options]) => [url, options?.method, options?.body])).toEqual([
      ['/api/entries/4/report', 'POST', JSON.stringify({ reason: 'spam', note: 'Links' })],
      ['/api/admin/moderation/reports', undefined, undefined],
      ['/api/admin/moderation/entries/4/decision', 'POST', JSON.stringify({ outcome: 'uphold', hide: 'hidden' })],
    ]);
  });

  it('gives the API’s code or a translation key when a request fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const refused = createModerationService(vi.fn().mockResolvedValue(
      json({ statusCode: 409, message: 'x', error: 'Conflict', code: 'REPORT_ALREADY_SENT' }, 409),
    ));
    await expect(refused.report(4, { reason: 'spam' })).resolves.toEqual({ data: null, error: 'apiError_REPORT_ALREADY_SENT' });

    const offline = createModerationService(vi.fn().mockRejectedValue(new Error('offline')));
    await expect(offline.report(4, { reason: 'spam' })).resolves.toEqual({ data: null, error: 'reportError' });
    await expect(offline.listCases()).resolves.toEqual({ data: null, error: 'moderationLoadError' });
    await expect(offline.decide(4, { outcome: 'dismiss' })).resolves.toEqual({ data: null, error: 'moderationDecisionError' });
  });
});
