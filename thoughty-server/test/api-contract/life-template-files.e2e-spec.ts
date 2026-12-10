import { describeContract } from './contract-suite';

interface TemplateFile { format: string; version: number; areas: { name: string; subAreas: string[]; metrics: { name: string; type: string; formula: string | null }[]; logs: { name: string }[] }[] }

/** Life ERP template files over HTTP: alice's area written by name, imported by bob as the same setup, and undone. */
describeContract('life-template-files', (context) => {
  const call: typeof context.client.call = (operation, options) => context.client.call(operation, options);

  it('writes an area as a template file that another writer imports, merging by name, and refuses what is not one', async () => {
    const { alice, bob } = context;
    const area = (await call('POST /api/life/areas', { as: alice, json: { name: 'Money', icon: '💶' }, status: 201 })).body as { id: number };
    const income = (await call('POST /api/life/areas/{id}/metrics', { as: alice, params: { id: area.id }, json: { name: 'Income', type: 'number', frequency: 'month', minValue: 0 }, status: 201 })).body as { id: number };
    const savings = (await call('POST /api/life/areas/{id}/metrics', { as: alice, params: { id: area.id }, json: { name: 'Savings', type: 'number', frequency: 'month', minValue: 0 }, status: 201 })).body as { id: number };
    await call('POST /api/life/areas/{id}/metrics', {
      as: alice, params: { id: area.id }, json: { name: 'Rate', type: 'formula', frequency: 'month', formula: `round({${savings.id}} / {${income.id}} * 100, 1)` }, status: 201,
    });
    await call('POST /api/life/areas/{id}/logs', { as: alice, params: { id: area.id }, json: { name: 'Purchases' }, status: 201 });

    const file = (await call('GET /api/life/templates/file', { as: alice, query: { areaId: String(area.id) }, status: 200 })).body as TemplateFile;
    expect(file).toMatchObject({ format: 'thoughty-life-template', version: 1, areas: [{ name: 'Money', subAreas: [], logs: [{ name: 'Purchases' }] }] });
    expect(file.areas[0]!.metrics.map((metric) => [metric.name, metric.type, metric.formula])).toEqual([
      ['Income', 'number', null], ['Savings', 'number', null], ['Rate', 'formula', 'round([Savings] / [Income] * 100, 1)'],
    ]);
    await call('GET /api/life/templates/file', { as: bob, query: { areaId: String(area.id) }, status: 404, code: 'LIFE_AREA_NOT_FOUND' });

    const created = (await call('POST /api/life/templates/file', { as: bob, json: file, status: 200 })).body as { areaIds: number[]; metricIds: number[]; logIds: number[] };
    expect([created.areaIds.length, created.metricIds.length, created.logIds.length]).toEqual([1, 3, 1]);
    expect((await call('GET /api/life/templates/file', { as: bob, status: 200 })).body).toEqual(file);
    await expect(call('POST /api/life/templates/file', { as: bob, json: file, status: 200 }).then((response) => response.body)).resolves.toMatchObject({ areaIds: [], keptAreas: 1, keptMetrics: 3, keptLogs: 1 });
    const { areaIds, subAreaIds, metricIds, scaleIds, logIds } = created as typeof created & { subAreaIds: number[]; scaleIds: number[] };
    await call('POST /api/life/templates/undo', { as: bob, json: { areaIds, subAreaIds, metricIds, scaleIds, logIds }, status: 200 });

    await call('POST /api/life/templates/file', { as: bob, json: { ...file, format: 'other' }, status: 400, code: 'VALIDATION_FAILED' });
    await call('POST /api/life/templates/file', { as: bob, json: { ...file, areas: [{ ...file.areas[0], metrics: [{ name: 'Bad', type: 'formula', frequency: 'month', formula: '[Nowhere] + 1' }] }] }, status: 400, code: 'LIFE_FORMULA_INVALID' });
  });

  it('adds a ready-made log to an area in the language asked, once', async () => {
    const { alice, bob } = context;
    const area = (await call('POST /api/life/areas', { as: alice, json: { name: 'Leisure' }, status: 201 })).body as { id: number };
    const added = (await call('POST /api/life/templates/ready-log', { as: alice, json: { areaId: area.id, key: 'events', language: 'es' }, status: 200 })).body as { logIds: number[] };
    expect(added.logIds).toHaveLength(1);
    const logs = (await call('GET /api/life/areas/{id}/logs', { as: alice, params: { id: area.id }, status: 200 })).body as { logs: { name: string; fields: { name: string }[] }[] };
    expect(logs.logs.map((log) => [log.name, log.fields.map((field) => field.name)])).toEqual([['Eventos', ['Tipo', 'Lugar', 'Con quién', 'Valoración']]]);
    await expect(call('POST /api/life/templates/ready-log', { as: alice, json: { areaId: area.id, key: 'events', language: 'es' }, status: 200 }).then((response) => response.body)).resolves.toMatchObject({ logIds: [], keptLogs: 1 });
    await call('POST /api/life/templates/ready-log', { as: bob, json: { areaId: area.id, key: 'events', language: 'es' }, status: 404, code: 'LIFE_AREA_NOT_FOUND' });
    await call('POST /api/life/templates/ready-log', { as: alice, json: { areaId: area.id, key: 'nope', language: 'es' }, status: 400, code: 'LIFE_TEMPLATE_UNKNOWN' });
  });
});
