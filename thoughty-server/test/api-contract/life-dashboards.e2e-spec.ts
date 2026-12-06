import { describeContract } from './contract-suite';

interface Widget { id: number; kind: string; metricId: number | null; logId: number | null; chart: string | null; span: string | null; position: number }
interface Dashboard { id: number; name: string; position: number; widgets: Widget[] }

/** Life ERP slice 13 over HTTP: score weights on areas and metrics, and dashboards with their widgets; bob never reaches alice's. */
describeContract('life-dashboards', (context) => {
  const call: typeof context.client.call = (operation, options) => context.client.call(operation, options);

  it('weighs areas and metrics, keeps dashboards and widgets in order, and keeps them the writer’s', async () => {
    const { alice, bob } = context;
    const area = (await call('POST /api/life/areas', { as: alice, json: { name: 'Work', scoreWeight: 2 }, status: 201 })).body as { id: number; scoreWeight: number };
    expect(area.scoreWeight).toBe(2);
    await call('PATCH /api/life/areas/{id}', { as: alice, params: { id: area.id }, json: { scoreWeight: 11 }, status: 400, code: 'VALIDATION_FAILED' });
    const metric = (await call('POST /api/life/areas/{id}/metrics', { as: alice, params: { id: area.id }, json: { name: 'Mood', type: 'rating', frequency: 'month', scoreWeight: 0 }, status: 201 })).body as { id: number; scoreWeight: number };
    expect(metric.scoreWeight).toBe(0);
    const changed = (await call('PATCH /api/life/metrics/{id}', { as: alice, params: { id: metric.id }, json: { scoreWeight: 4 }, status: 200 })).body as { scoreWeight: number };
    expect(changed.scoreWeight).toBe(4);
    const log = (await call('POST /api/life/areas/{id}/logs', { as: alice, params: { id: area.id }, json: { name: 'Projects' }, status: 201 })).body as { id: number };

    const overview = (await call('POST /api/life/dashboards', {
      as: alice,
      json: { name: 'Overview', widgets: [{ kind: 'scores' }, { kind: 'metric', metricId: metric.id, chart: 'heatmap' }] },
      status: 201,
    })).body as Dashboard;
    expect(overview.widgets).toMatchObject([{ kind: 'scores', chart: 'line', span: 'month', position: 0 }, { kind: 'metric', metricId: metric.id, chart: 'heatmap', position: 1 }]);
    const money = (await call('POST /api/life/dashboards', { as: alice, json: { name: 'Money' }, status: 201 })).body as Dashboard;
    const widget = (await call('POST /api/life/dashboards/{id}/widgets', { as: alice, params: { id: money.id }, json: { kind: 'log', logId: log.id }, status: 201 })).body as Widget;
    await call('POST /api/life/dashboards/{id}/widgets', { as: alice, params: { id: money.id }, json: { kind: 'goals', metricId: metric.id }, status: 400, code: 'LIFE_WIDGET_INVALID' });
    await call('POST /api/life/dashboards/{id}/widgets', { as: alice, params: { id: money.id }, json: { kind: 'pie' }, status: 400, code: 'VALIDATION_FAILED' });
    const wheel = (await call('PATCH /api/life/widgets/{id}', { as: alice, params: { id: widget.id }, json: { kind: 'wheel', span: 'quarter' }, status: 200 })).body as Widget;
    expect(wheel).toMatchObject({ kind: 'wheel', logId: null, span: 'quarter' });
    await call('PATCH /api/life/dashboards/{id}', { as: alice, params: { id: money.id }, json: { name: 'Money and assets' }, status: 200 });

    const ordered = (await call('PUT /api/life/dashboards/order', { as: alice, json: { ids: [money.id, overview.id] }, status: 200 })).body as { dashboards: Dashboard[]; limit: number; widgetLimit: number };
    expect(ordered.dashboards.map((each) => each.name)).toEqual(['Money and assets', 'Overview']);
    expect(ordered).toMatchObject({ limit: 10, widgetLimit: 20 });
    const [scores, chart] = overview.widgets;
    const reordered = (await call('PUT /api/life/dashboards/{id}/widgets/order', { as: alice, params: { id: overview.id }, json: { ids: [chart!.id, scores!.id] }, status: 200 })).body as Dashboard;
    expect(reordered.widgets.map((each) => each.kind)).toEqual(['metric', 'scores']);
    await call('PUT /api/life/dashboards/{id}/widgets/order', { as: alice, params: { id: overview.id }, json: { ids: [chart!.id] }, status: 400, code: 'LIFE_ORDER_INVALID' });

    // bob sees none of alice's dashboards, and shows none of her metrics
    expect(((await call('GET /api/life/dashboards', { as: bob, status: 200 })).body as { dashboards: Dashboard[] }).dashboards).toEqual([]);
    await call('PATCH /api/life/dashboards/{id}', { as: bob, params: { id: overview.id }, json: { name: 'Mine' }, status: 404, code: 'LIFE_DASHBOARD_NOT_FOUND' });
    await call('DELETE /api/life/widgets/{id}', { as: bob, params: { id: wheel.id }, status: 404, code: 'LIFE_WIDGET_NOT_FOUND' });
    await call('POST /api/life/dashboards', { as: bob, json: { name: 'Mine', widgets: [{ kind: 'latest', metricId: metric.id }] }, status: 404, code: 'LIFE_METRIC_NOT_FOUND' });

    await call('DELETE /api/life/widgets/{id}', { as: alice, params: { id: wheel.id }, status: 200 });
    await call('DELETE /api/life/metrics/{id}', { as: alice, params: { id: metric.id }, status: 200 });
    await call('DELETE /api/life/dashboards/{id}', { as: alice, params: { id: money.id }, status: 200 });
    const left = (await call('GET /api/life/dashboards', { as: alice, status: 200 })).body as { dashboards: Dashboard[] };
    expect(left.dashboards).toMatchObject([{ name: 'Overview', widgets: [{ kind: 'scores' }] }]);
  });
});
