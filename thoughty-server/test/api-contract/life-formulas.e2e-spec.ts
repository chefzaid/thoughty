import { describeContract } from './contract-suite';

interface Metric { id: number; type: string; unit: string | null; checkIn: boolean; formula: string | null }

/** Life ERP slice 9 over HTTP (ADR 0031): formula metrics, the metrics they read, and a template's formula; bob never reaches alice's. */
describeContract('life-formulas', (context) => {
  const call: typeof context.client.call = (operation, options) => context.client.call(operation, options);

  it('keeps a formula with what it reads, refuses a loop, a typed value and letting an input go', async () => {
    const { alice, bob } = context;
    const area = (await call('POST /api/life/areas', { as: alice, json: { name: 'Finances' }, status: 201 })).body as { id: number };
    const metric = async (json: Record<string, unknown>) =>
      (await call('POST /api/life/areas/{id}/metrics', { as: alice, params: { id: area.id }, json, status: 201 })).body as Metric;
    const income = await metric({ name: 'Income', type: 'number', frequency: 'month' });
    const savings = await metric({ name: 'Savings', type: 'number', frequency: 'month' });

    const rate = await metric({ name: 'Savings rate', type: 'formula', frequency: 'month', unit: '%', formula: `ratio({${savings.id}}; {${income.id}}) × 100` });
    expect(rate).toMatchObject({ type: 'formula', unit: '%', checkIn: false, formula: `ratio({${savings.id}}; {${income.id}}) × 100` });
    const yearly = await metric({ name: 'Rate of the year', type: 'formula', frequency: 'year', formula: `average({${rate.id}})` });

    await call('POST /api/life/areas/{id}/metrics', {
      as: alice, params: { id: area.id }, json: { name: 'Odd', type: 'formula', frequency: 'year', formula: `{${income.id}} * 2` }, status: 400, code: 'LIFE_FORMULA_INVALID',
    });
    await call('POST /api/life/areas/{id}/metrics', {
      as: alice, params: { id: area.id }, json: { name: 'Odd', type: 'number', frequency: 'month', formula: '1' }, status: 400, code: 'LIFE_METRIC_SCALE_INVALID',
    });
    await call('PATCH /api/life/metrics/{id}', { as: alice, params: { id: rate.id }, json: { formula: `{${yearly.id}} + 1` }, status: 400, code: 'LIFE_FORMULA_LOOP' });
    await call('PATCH /api/life/metrics/{id}', { as: bob, params: { id: rate.id }, json: { formula: '1' }, status: 404, code: 'LIFE_METRIC_NOT_FOUND' });
    await call('PUT /api/life/metrics/{id}/values/{period}', { as: alice, params: { id: rate.id, period: '2026-03' }, json: { value: 10 }, status: 409, code: 'LIFE_FORMULA_CALCULATED' });
    await call('DELETE /api/life/metrics/{id}/values/{period}', { as: alice, params: { id: rate.id, period: '2026-03' }, status: 409, code: 'LIFE_FORMULA_CALCULATED' });
    await call('DELETE /api/life/metrics/{id}', { as: alice, params: { id: income.id }, status: 409, code: 'LIFE_METRIC_USED_IN_FORMULA' });
    await call('PATCH /api/life/metrics/{id}', { as: alice, params: { id: savings.id }, json: { frequency: 'week' }, status: 409, code: 'LIFE_METRIC_USED_IN_FORMULA' });

    const changed = (await call('PATCH /api/life/metrics/{id}', { as: alice, params: { id: rate.id }, json: { formula: `{${savings.id}} / 12` }, status: 200 })).body as Metric;
    expect(changed.formula).toBe(`{${savings.id}} / 12`);
    await call('DELETE /api/life/metrics/{id}', { as: alice, params: { id: income.id }, status: 200 });

    const detail = (await call('GET /api/life/areas/{id}', { as: alice, params: { id: area.id }, status: 200 })).body as { metrics: Metric[] };
    expect(detail.metrics.map((each) => [each.type, each.formula])).toEqual([['number', null], ['formula', `{${savings.id}} / 12`], ['formula', `average({${rate.id}})`]]);
    const download = JSON.parse((await call('GET /api/config/download-data', { as: alice, status: 200, contentType: /^application\/json/ })).text) as {
      lifeErp: { metrics: { name: string; formula: string | null; values: unknown[] }[] }[];
    };
    expect(download.lifeErp[0].metrics.find((each) => each.name === 'Savings rate')).toMatchObject({ formula: `{${savings.id}} / 12`, values: [] });
  });

  it('shows a template’s formula by names, and applies it with the metrics it reads', async () => {
    const { alice } = context;
    const catalog = (await call('GET /api/life/templates', { as: alice, query: { language: 'es' }, status: 200 })).body as {
      areas: { key: string; metrics: { key: string; formula: string | null; inputs: string[] }[] }[];
    };
    const rate = catalog.areas.find((area) => area.key === 'finances')?.metrics.find((each) => each.key === 'savings-rate');
    expect(rate).toMatchObject({ formula: 'ratio([Ahorro], [Ingresos]) * 100', inputs: ['savings', 'income'] });

    await call('POST /api/life/templates/apply', { as: alice, json: { language: 'es', areas: [{ key: 'finances', metrics: ['savings-rate'] }] }, status: 200 });
    const { areas } = (await call('GET /api/life/areas', { as: alice, status: 200 })).body as { areas: { id: number; name: string }[] };
    const area = areas.find((each) => each.name === 'Finanzas')!;
    const detail = (await call('GET /api/life/areas/{id}', { as: alice, params: { id: area.id }, status: 200 })).body as { metrics: (Metric & { name: string })[] };
    const [ingresos, ahorro, tasa] = detail.metrics;
    expect([ingresos.name, ahorro.name, tasa.name]).toEqual(['Ingresos', 'Ahorro', 'Tasa de ahorro']);
    expect(tasa.formula).toBe(`ratio({${ahorro.id}}, {${ingresos.id}}) * 100`);
  });
});
