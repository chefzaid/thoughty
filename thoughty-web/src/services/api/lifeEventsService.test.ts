import { describe, expect, it, vi } from 'vitest';

import { createLifeEventsService } from './lifeEventsService';

const ok = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } });

describe('lifeEventsService', () => {
  it('reads, marks and unmarks life events at their addresses', async () => {
    const authFetch = vi.fn().mockImplementation(() => Promise.resolve(ok({ success: true })));
    const service = createLifeEventsService(authFetch);

    await service.events();
    await service.mark(120, { impact: 2, areaId: 4 });
    await service.unmark(120);

    expect(authFetch.mock.calls.map(([url, options]) => [url, options?.method, options?.body])).toEqual([
      ['/api/life/events', undefined, undefined],
      ['/api/life/events/120', 'PUT', '{"impact":2,"areaId":4}'],
      ['/api/life/events/120', 'DELETE', undefined],
    ]);
  });

  it('says why a request failed', async () => {
    const authFetch = vi.fn().mockResolvedValue(new Response(JSON.stringify({ code: 'ENTRY_NOT_FOUND', message: 'Entry not found' }), { status: 404, headers: { 'Content-Type': 'application/json' } }));
    const result = await createLifeEventsService(authFetch).mark(9, { impact: 1 });
    expect(result.data).toBeNull();
    expect(result.error).toBeTruthy();
  });
});
