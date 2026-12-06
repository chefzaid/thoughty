import { describeContract } from './contract-suite';

interface Metric { id: number; target: number | null; habit: boolean; plannedDays: number[] }
interface Goal { id: number; metricId: number | null; logId: number | null; logFieldId: number | null; measure: string; target: number; span: string }

/** Life ERP slice 12 over HTTP: a metric's target, habit and planned days, and goals on metrics and logs; bob never reaches alice's. */
describeContract('life-goals', (context) => {
  const call: typeof context.client.call = (operation, options) => context.client.call(operation, options);

  it('aims a metric, plans it in the week, sets goals on a metric and a log, and keeps them the writer’s', async () => {
    const { alice, bob } = context;
    const area = ((await call('POST /api/life/areas', { as: alice, json: { name: 'Health' }, status: 201 })).body as { id: number }).id;
    const metric = async (json: Record<string, unknown>, status = 201) =>
      (await call('POST /api/life/areas/{id}/metrics', { as: alice, params: { id: area }, json, status })).body as Metric;

    const happiness = await metric({ name: 'Happiness', type: 'rating', frequency: 'month', target: 4 });
    expect(happiness).toMatchObject({ target: 4, habit: false, plannedDays: [] });
    const stretched = await metric({ name: 'Stretched', type: 'boolean', frequency: 'day', habit: true, plannedDays: [5, 1] });
    expect(stretched).toMatchObject({ habit: true, plannedDays: [1, 5] });
    await call('POST /api/life/areas/{id}/metrics', { as: alice, params: { id: area }, json: { name: 'Odd', type: 'rating', frequency: 'month', target: 9 }, status: 400, code: 'LIFE_METRIC_TARGET_INVALID' });
    await call('POST /api/life/areas/{id}/metrics', { as: alice, params: { id: area }, json: { name: 'Odd', type: 'rating', frequency: 'month', habit: true }, status: 400, code: 'LIFE_METRIC_HABIT_INVALID' });
    await call('POST /api/life/areas/{id}/metrics', { as: alice, params: { id: area }, json: { name: 'Odd', type: 'rating', frequency: 'month', plannedDays: [1] }, status: 400, code: 'LIFE_METRIC_PLAN_INVALID' });
    await call('POST /api/life/areas/{id}/metrics', { as: alice, params: { id: area }, json: { name: 'Odd', type: 'number', frequency: 'month', plannedDays: [8] }, status: 400, code: 'VALIDATION_FAILED' });

    const books = (await call('POST /api/life/areas/{id}/logs', { as: alice, params: { id: area }, json: { name: 'Books', fields: [{ name: 'Pages', type: 'number' }] }, status: 201 })).body as { id: number; fields: { id: number }[] };
    const goal = async (json: Record<string, unknown>) => (await call('POST /api/life/goals', { as: alice, json, status: 201 })).body as Goal;
    const average = await goal({ metricId: happiness.id, measure: 'average', comparison: 'at_least', target: 4, span: 'year' });
    const read = await goal({ name: 'Read more', logId: books.id, measure: 'count', comparison: 'at_least', target: 20, span: 'year' });
    await goal({ logId: books.id, logFieldId: books.fields[0].id, measure: 'total', comparison: 'at_least', target: 5000, span: 'dates', startsOn: '2026-01-01', endsOn: '2026-06-30' });
    await call('POST /api/life/goals', { as: alice, json: { metricId: happiness.id, measure: 'count', comparison: 'at_least', target: 4, span: 'week' }, status: 400, code: 'LIFE_GOAL_INVALID' });
    await call('POST /api/life/goals', { as: alice, json: { metricId: happiness.id, measure: 'average', comparison: 'at_least', target: 4, span: 'dates' }, status: 400, code: 'LIFE_DATES_INVALID' });
    await call('POST /api/life/goals', { as: alice, json: { metricId: happiness.id, measure: 'median', comparison: 'at_least', target: 4, span: 'year' }, status: 400, code: 'VALIDATION_FAILED' });

    const changed = (await call('PATCH /api/life/goals/{id}', { as: alice, params: { id: average.id }, json: { target: 3.5 }, status: 200 })).body as Goal;
    expect(changed).toMatchObject({ id: average.id, metricId: happiness.id, measure: 'average', target: 3.5 });
    const listed = (await call('GET /api/life/goals', { as: alice, status: 200 })).body as { goals: Goal[]; limit: number };
    expect(listed.goals.map((each) => each.id)).toEqual([average.id, read.id, expect.any(Number)]);

    // bob sees none of alice's goals, and aims at none of her metrics or logs
    expect(((await call('GET /api/life/goals', { as: bob, status: 200 })).body as { goals: Goal[] }).goals).toEqual([]);
    await call('PATCH /api/life/goals/{id}', { as: bob, params: { id: read.id }, json: { target: 1 }, status: 404, code: 'LIFE_GOAL_NOT_FOUND' });
    await call('DELETE /api/life/goals/{id}', { as: bob, params: { id: read.id }, status: 404, code: 'LIFE_GOAL_NOT_FOUND' });
    await call('POST /api/life/goals', { as: bob, json: { metricId: happiness.id, measure: 'average', comparison: 'at_least', target: 4, span: 'year' }, status: 404, code: 'LIFE_METRIC_NOT_FOUND' });
    await call('POST /api/life/goals', { as: bob, json: { logId: books.id, measure: 'count', comparison: 'at_least', target: 4, span: 'year' }, status: 404, code: 'LIFE_LOG_NOT_FOUND' });

    await call('DELETE /api/life/goals/{id}', { as: alice, params: { id: read.id }, status: 200 });
    await call('DELETE /api/life/metrics/{id}', { as: alice, params: { id: happiness.id }, status: 200 });
    expect(((await call('GET /api/life/goals', { as: alice, status: 200 })).body as { goals: Goal[] }).goals).toHaveLength(1);
  });
});
