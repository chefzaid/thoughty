import { describe, expect, it, vi } from 'vitest';

import { createLifeLogService } from './lifeLogService';

const ok = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } });

describe('lifeLogService', () => {
  it('reads and changes logs, their fields and items at their addresses', async () => {
    const authFetch = vi.fn().mockImplementation(() => Promise.resolve(ok({ success: true })));
    const service = createLifeLogService(authFetch);

    await service.logs(3);
    await service.createLog(3, { name: 'Trips' });
    await service.updateLog(4, { archived: true });
    await service.deleteLog(4);
    await service.createField(4, { name: 'Country', type: 'text' });
    await service.updateField(31, { name: 'Land' });
    await service.deleteField(31);
    await service.items(4);
    await service.createItem(4, { title: 'Lisbon' });
    await service.updateItem(120, { status: 'done' });
    await service.deleteItem(120);

    expect(authFetch.mock.calls.map(([url, options]) => [url, options?.method, options?.body])).toEqual([
      ['/api/life/areas/3/logs', undefined, undefined],
      ['/api/life/areas/3/logs', 'POST', '{"name":"Trips"}'],
      ['/api/life/logs/4', 'PATCH', '{"archived":true}'],
      ['/api/life/logs/4', 'DELETE', undefined],
      ['/api/life/logs/4/fields', 'POST', '{"name":"Country","type":"text"}'],
      ['/api/life/log-fields/31', 'PATCH', '{"name":"Land"}'],
      ['/api/life/log-fields/31', 'DELETE', undefined],
      ['/api/life/logs/4/items', undefined, undefined],
      ['/api/life/logs/4/items', 'POST', '{"title":"Lisbon"}'],
      ['/api/life/log-items/120', 'PATCH', '{"status":"done"}'],
      ['/api/life/log-items/120', 'DELETE', undefined],
    ]);
  });

  it('gives the API error code to translate, or a translation key when the request fails', async () => {
    const invalid = new Response(JSON.stringify({ statusCode: 400, message: 'No', code: 'LIFE_LOG_VALUE_INVALID' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
    const service = createLifeLogService(vi.fn().mockResolvedValueOnce(invalid).mockRejectedValue(new Error('offline')));
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    await expect(service.createItem(4, { title: 'Bad' })).resolves.toEqual({ data: null, error: 'apiError_LIFE_LOG_VALUE_INVALID' });
    await expect(service.items(4)).resolves.toEqual({ data: null, error: 'lifeLoadFailed' });
    await expect(service.deleteItem(4)).resolves.toEqual({ data: null, error: 'lifeDeleteFailed' });
  });
});
