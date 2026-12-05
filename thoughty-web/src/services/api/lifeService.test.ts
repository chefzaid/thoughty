import { describe, expect, it, vi } from 'vitest';

import { createLifeService } from './lifeService';

const ok = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } });

describe('lifeService', () => {
  it('reads and changes areas, sub-areas, metrics and values at their addresses', async () => {
    const authFetch = vi.fn().mockImplementation(() => Promise.resolve(ok({ success: true })));
    const service = createLifeService(authFetch);

    await service.areas();
    await service.createArea({ name: 'Health' });
    await service.reorderAreas([2, 1]);
    await service.area(1);
    await service.updateArea(1, { archived: true });
    await service.deleteArea(1);
    await service.createSubArea(1, 'Sleep');
    await service.updateSubArea(4, 'Rest');
    await service.deleteSubArea(4);
    await service.createMetric(1, { name: 'Mood', type: 'rating', frequency: 'month' });
    await service.reorderMetrics(1, [7, 6]);
    await service.updateMetric(6, { name: 'Happiness' });
    await service.deleteMetric(6);
    await service.values(1);
    await service.setValue(6, '2026-03', { value: 4 });
    await service.clearValue(6, '2026');
    await service.templates('fr');
    await service.applyTemplate({ language: 'fr', areas: [{ key: 'life', metrics: ['happiness'] }] });
    await service.undoTemplate({ areaIds: [1], subAreaIds: [], metricIds: [6], logIds: [3], keptAreas: 0, keptMetrics: 1 } as never);

    expect(authFetch.mock.calls.map(([url, options]) => [url, options?.method, options?.body])).toEqual([
      ['/api/life/areas', undefined, undefined],
      ['/api/life/areas', 'POST', '{"name":"Health"}'],
      ['/api/life/areas/order', 'PUT', '{"ids":[2,1]}'],
      ['/api/life/areas/1', undefined, undefined],
      ['/api/life/areas/1', 'PATCH', '{"archived":true}'],
      ['/api/life/areas/1', 'DELETE', undefined],
      ['/api/life/areas/1/sub-areas', 'POST', '{"name":"Sleep"}'],
      ['/api/life/sub-areas/4', 'PATCH', '{"name":"Rest"}'],
      ['/api/life/sub-areas/4', 'DELETE', undefined],
      ['/api/life/areas/1/metrics', 'POST', '{"name":"Mood","type":"rating","frequency":"month"}'],
      ['/api/life/areas/1/metrics/order', 'PUT', '{"ids":[7,6]}'],
      ['/api/life/metrics/6', 'PATCH', '{"name":"Happiness"}'],
      ['/api/life/metrics/6', 'DELETE', undefined],
      ['/api/life/areas/1/values', undefined, undefined],
      ['/api/life/metrics/6/values/2026-03', 'PUT', '{"value":4}'],
      ['/api/life/metrics/6/values/2026', 'DELETE', undefined],
      ['/api/life/templates?language=fr', undefined, undefined],
      ['/api/life/templates/apply', 'POST', '{"language":"fr","areas":[{"key":"life","metrics":["happiness"]}]}'],
      // Only the ids go back: the counts of what was kept are not the API's to read
      ['/api/life/templates/undo', 'POST', '{"areaIds":[1],"subAreaIds":[],"metricIds":[6],"logIds":[3]}'],
    ]);
  });

  it('gives the API error code to translate, or a translation key when the request fails', async () => {
    const outOfRange = new Response(
      JSON.stringify({ statusCode: 400, message: 'Out of range', code: 'LIFE_VALUE_OUT_OF_RANGE' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } },
    );
    const service = createLifeService(vi.fn().mockResolvedValueOnce(outOfRange).mockRejectedValue(new Error('offline')));
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    await expect(service.setValue(6, '2026-03', { value: 9 })).resolves.toEqual({ data: null, error: 'apiError_LIFE_VALUE_OUT_OF_RANGE' });
    await expect(service.areas()).resolves.toEqual({ data: null, error: 'lifeLoadFailed' });
    await expect(service.reorderAreas([1])).resolves.toEqual({ data: null, error: 'lifeReorderFailed' });
    await expect(service.deleteMetric(6)).resolves.toEqual({ data: null, error: 'lifeDeleteFailed' });
    await expect(service.clearValue(6, '2026')).resolves.toEqual({ data: null, error: 'lifeValueSaveFailed' });
    await expect(service.updateArea(1, { name: 'Body' })).resolves.toEqual({ data: null, error: 'lifeSaveFailed' });
  });
});
