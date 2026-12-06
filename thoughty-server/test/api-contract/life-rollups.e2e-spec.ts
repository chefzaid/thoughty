import { describeContract } from './contract-suite';

interface Metric { id: number; type: string; rollup: string | null; logId: number | null; logFieldId: number | null; checkIn: boolean }
interface Value { metricId: number; period: string; value: number | null; counted: boolean }

/** Life ERP slice 10 over HTTP: roll-ups, metrics fed by a log of another area, and formulas across areas; bob never reaches alice's. */
describeContract('life-rollups', (context) => {
  const call: typeof context.client.call = (operation, options) => context.client.call(operation, options);

  it('feeds a metric from another area’s log, rolls up a daily metric read bare by a formula of another area, and lists what can be read', async () => {
    const { alice, bob } = context;
    const area = async (name: string) => ((await call('POST /api/life/areas', { as: alice, json: { name }, status: 201 })).body as { id: number }).id;
    const travels = await area('Travels');
    const finances = await area('Finances');
    const metric = async (areaId: number, json: Record<string, unknown>) =>
      (await call('POST /api/life/areas/{id}/metrics', { as: alice, params: { id: areaId }, json, status: 201 })).body as Metric;
    const trips = (await call('POST /api/life/areas/{id}/logs', {
      as: alice, params: { id: travels }, json: { name: 'Trips', fields: [{ name: 'Expenses', type: 'money', unit: '€' }] }, status: 201,
    })).body as { id: number; fields: { id: number }[] };
    const [expenses] = trips.fields;
    await call('POST /api/life/logs/{id}/items', { as: alice, params: { id: trips.id }, json: { title: 'Lisbon', occurredOn: '2025-05-10', values: [{ fieldId: expenses.id, value: 640.5 }] }, status: 201 });

    const spent = await metric(finances, { name: 'Travels', type: 'log', frequency: 'year', unit: '€', logId: trips.id, logFieldId: expenses.id });
    expect(spent).toMatchObject({ type: 'log', logId: trips.id, logFieldId: expenses.id, rollup: null, checkIn: false });
    await call('POST /api/life/areas/{id}/metrics', { as: bob, params: { id: finances }, json: { name: 'Mine', type: 'number', frequency: 'year' }, status: 404, code: 'LIFE_AREA_NOT_FOUND' });
    await call('PUT /api/life/metrics/{id}/values/{period}', { as: alice, params: { id: spent.id, period: '2025' }, json: { value: 1 }, status: 409, code: 'LIFE_LOG_FED' });
    await call('PUT /api/life/metrics/{id}/values/{period}', { as: alice, params: { id: spent.id, period: '2018' }, json: { value: 300 }, status: 200 });
    await call('DELETE /api/life/logs/{id}', { as: alice, params: { id: trips.id }, status: 409, code: 'LIFE_LOG_FEEDS_METRIC' });
    await call('DELETE /api/life/log-fields/{id}', { as: alice, params: { id: expenses.id }, status: 409, code: 'LIFE_LOG_FEEDS_METRIC' });
    await call('DELETE /api/life/areas/{id}', { as: alice, params: { id: travels }, status: 409, code: 'LIFE_LOG_FEEDS_METRIC' });

    const steps = await metric(travels, { name: 'Steps', type: 'number', frequency: 'day', rollup: 'sum' });
    expect(steps.rollup).toBe('sum');
    await call('PUT /api/life/metrics/{id}/values/{period}', { as: alice, params: { id: steps.id, period: '2026-03-02' }, json: { value: 9000 }, status: 200 });
    const walked = await metric(finances, { name: 'Walked', type: 'formula', frequency: 'month', formula: `{${steps.id}} / 1000 + 0 * {${spent.id}}` });
    await call('PATCH /api/life/metrics/{id}', { as: alice, params: { id: steps.id }, json: { rollup: null }, status: 409, code: 'LIFE_METRIC_USED_IN_FORMULA' });
    await call('PATCH /api/life/metrics/{id}', { as: alice, params: { id: steps.id }, json: { formula: `{${walked.id}}` }, status: 400, code: 'LIFE_METRIC_SCALE_INVALID' });
    await call('POST /api/life/areas/{id}/metrics', {
      as: alice, params: { id: finances }, json: { name: 'Odd', type: 'formula', frequency: 'year', formula: `{${steps.id}} + {${walked.id}}` }, status: 400, code: 'LIFE_FORMULA_INVALID',
    });

    const { values } = (await call('GET /api/life/areas/{id}/values', { as: alice, params: { id: finances }, status: 200 })).body as { values: Value[] };
    expect(values.map((value) => [value.metricId, value.period, value.value, value.counted])).toEqual([
      [spent.id, '2018', 300, false], [spent.id, '2025', 640.5, true], [steps.id, '2026-03-02', 9000, false],
    ]);

    const inputs = (await call('GET /api/life/inputs', { as: alice, status: 200 })).body as { metrics: Metric[]; logs: { id: number }[] };
    expect(inputs.metrics.map((each) => each.id)).toEqual([steps.id, spent.id, walked.id]);
    expect(inputs.logs.map((each) => each.id)).toEqual([trips.id]);
    expect((await call('GET /api/life/inputs', { as: bob, status: 200 })).body).toEqual({ metrics: [], logs: [] });
    await call('DELETE /api/life/areas/{id}', { as: alice, params: { id: travels }, status: 409, code: 'LIFE_METRIC_USED_IN_FORMULA' });
  });
});
