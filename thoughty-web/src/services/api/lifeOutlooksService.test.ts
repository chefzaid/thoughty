import { describe, expect, it, vi } from 'vitest';

import { createLifeOutlooksService } from './lifeOutlooksService';

const ok = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } });

describe('lifeOutlooksService', () => {
  it('reads and writes year outlooks at their addresses', async () => {
    const authFetch = vi.fn().mockImplementation(() => Promise.resolve(ok({ outlook: null })));
    const service = createLifeOutlooksService(authFetch);

    await service.outlooks();
    await service.set(2026, { areaId: 4, hope: 7, intention: 'Slow down' });

    expect(authFetch.mock.calls.map(([url, options]) => [url, options?.method, options?.body])).toEqual([
      ['/api/life/outlooks', undefined, undefined],
      ['/api/life/outlooks/2026', 'PUT', '{"areaId":4,"hope":7,"intention":"Slow down"}'],
    ]);
  });

  it('says why a request failed', async () => {
    const authFetch = vi.fn().mockResolvedValue(new Response(JSON.stringify({ code: 'LIFE_AREA_NOT_FOUND', message: 'Life area not found' }), { status: 404, headers: { 'Content-Type': 'application/json' } }));
    const result = await createLifeOutlooksService(authFetch).set(2026, { areaId: 9, hope: 1 });
    expect(result.data).toBeNull();
    expect(result.error).toBeTruthy();
  });
});
