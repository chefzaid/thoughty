import { describe, expect, it, vi } from 'vitest';

import { createLifeDashboardService } from './lifeDashboardService';

const ok = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } });

describe('lifeDashboardService', () => {
  it('reads, adds, renames, orders and deletes dashboards and their widgets at their addresses', async () => {
    const authFetch = vi.fn().mockImplementation(() => Promise.resolve(ok({ success: true })));
    const service = createLifeDashboardService(authFetch);

    await service.dashboards();
    await service.createDashboard('Overview', [{ kind: 'scores' }]);
    await service.createDashboard('Money');
    await service.renameDashboard(2, 'Life');
    await service.reorderDashboards([3, 2]);
    await service.deleteDashboard(2);
    await service.addWidget(3, { kind: 'metric', metricId: 12, chart: 'bar' });
    await service.updateWidget(5, { chart: 'line' });
    await service.reorderWidgets(3, [6, 5]);
    await service.deleteWidget(5);

    expect(authFetch.mock.calls.map(([url, options]) => [url, options?.method, options?.body])).toEqual([
      ['/api/life/dashboards', undefined, undefined],
      ['/api/life/dashboards', 'POST', '{"name":"Overview","widgets":[{"kind":"scores"}]}'],
      ['/api/life/dashboards', 'POST', '{"name":"Money","widgets":[]}'],
      ['/api/life/dashboards/2', 'PATCH', '{"name":"Life"}'],
      ['/api/life/dashboards/order', 'PUT', '{"ids":[3,2]}'],
      ['/api/life/dashboards/2', 'DELETE', undefined],
      ['/api/life/dashboards/3/widgets', 'POST', '{"kind":"metric","metricId":12,"chart":"bar"}'],
      ['/api/life/widgets/5', 'PATCH', '{"chart":"line"}'],
      ['/api/life/dashboards/3/widgets/order', 'PUT', '{"ids":[6,5]}'],
      ['/api/life/widgets/5', 'DELETE', undefined],
    ]);
  });

  it('gives the API error code to translate, or a translation key when the request fails', async () => {
    const invalid = new Response(JSON.stringify({ statusCode: 400, message: 'No', code: 'LIFE_WIDGET_INVALID' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
    const service = createLifeDashboardService(vi.fn().mockResolvedValueOnce(invalid).mockRejectedValue(new Error('offline')));
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    await expect(service.addWidget(3, { kind: 'goals', metricId: 4 })).resolves.toEqual({ data: null, error: 'apiError_LIFE_WIDGET_INVALID' });
    await expect(service.dashboards()).resolves.toEqual({ data: null, error: 'lifeLoadFailed' });
    await expect(service.reorderWidgets(3, [5])).resolves.toEqual({ data: null, error: 'lifeReorderFailed' });
  });
});
