import { describeContract } from './contract-suite';
import type { ContractUser } from './contract-client';

interface Metric { id: number; name: string; scaleId: number | null; minValue: number | null; maxValue: number | null; labels: unknown[]; startsOn: string | null; endsOn: string | null; eraId: number | null }

/** Life ERP's scale presets, dates and succession over HTTP (ADR 0029, slice 4): alice's own; bob never reaches them. */
describeContract('life-definitions', (context) => {
  const call: typeof context.client.call = (operation, options) => context.client.call(operation, options);
  const areaOf = async (as: ContractUser, name: string, extra: Record<string, unknown> = {}) =>
    (await call('POST /api/life/areas', { as, json: { name, ...extra }, status: 201 })).body as { id: number; startsOn: string | null; endsOn: string | null; eraId: number | null };
  const metricIn = async (as: ContractUser, areaId: number, json: Record<string, unknown>) =>
    (await call('POST /api/life/areas/{id}/metrics', { as, params: { id: areaId }, json, status: 201 })).body as Metric;

  it('shares a scale preset with ratings, changes them with it and leaves them its words when deleted', async () => {
    const { alice, bob } = context;
    const quality = (await call('POST /api/life/scales', {
      as: alice, json: { name: 'Quality', minValue: 1, maxValue: 5, labels: [{ value: 5, label: 'Excellent' }] }, status: 201,
    })).body as { id: number };
    await call('POST /api/life/scales', { as: alice, json: { name: 'quality', minValue: 1, maxValue: 3, labels: [] }, status: 409, code: 'LIFE_SCALE_NAME_TAKEN' });
    await call('POST /api/life/scales', { as: alice, json: { name: 'Flat', minValue: 3, maxValue: 3, labels: [] }, status: 400, code: 'LIFE_METRIC_SCALE_INVALID' });
    const area = await areaOf(alice, 'Mind');
    const mood = await metricIn(alice, area.id, { name: 'Mood', type: 'rating', frequency: 'month', scaleId: quality.id });
    expect(mood).toMatchObject({ scaleId: quality.id, minValue: 1, maxValue: 5, labels: [{ value: 5, label: 'Excellent' }] });
    await call('POST /api/life/areas/{id}/metrics', { as: alice, params: { id: area.id }, json: { name: 'Weight', type: 'number', frequency: 'year', scaleId: quality.id }, status: 400, code: 'LIFE_METRIC_SCALE_INVALID' });
    const bobs = await areaOf(bob, 'Mind');
    await call('POST /api/life/areas/{id}/metrics', { as: bob, params: { id: bobs.id }, json: { name: 'Mood', type: 'rating', frequency: 'month', scaleId: quality.id }, status: 404, code: 'LIFE_SCALE_NOT_FOUND' });
    await call('PATCH /api/life/scales/{id}', { as: bob, params: { id: quality.id }, json: { name: 'Mine' }, status: 404, code: 'LIFE_SCALE_NOT_FOUND' });
    await call('PUT /api/life/metrics/{id}/values/{period}', { as: alice, params: { id: mood.id, period: '2026-01' }, json: { value: 5 }, status: 200 });

    await call('PATCH /api/life/scales/{id}', { as: alice, params: { id: quality.id }, json: { maxValue: 4, labels: [] }, status: 409, code: 'LIFE_METRIC_VALUES_OUT_OF_RANGE' });
    await call('PATCH /api/life/scales/{id}', { as: alice, params: { id: quality.id }, json: { maxValue: 10, labels: [{ value: 10, label: 'Best' }] }, status: 200 });
    const detail = (await call('GET /api/life/areas/{id}', { as: alice, params: { id: area.id }, status: 200 })).body as { metrics: Metric[] };
    expect(detail.metrics[0]).toMatchObject({ maxValue: 10, labels: [{ value: 10, label: 'Best' }] });
    expect((await call('GET /api/life/scales', { as: alice, status: 200 })).body).toEqual({
      scales: [{ id: quality.id, name: 'Quality', minValue: 1, maxValue: 10, labels: [{ value: 10, label: 'Best' }], metricCount: 1 }],
      limit: 50,
    });

    await call('DELETE /api/life/scales/{id}', { as: alice, params: { id: quality.id }, status: 200 });
    const kept = (await call('GET /api/life/areas/{id}', { as: alice, params: { id: area.id }, status: 200 })).body as { metrics: Metric[] };
    expect(kept.metrics[0]).toMatchObject({ scaleId: null, maxValue: 10, labels: [{ value: 10, label: 'Best' }] });
    const download = JSON.parse((await call('GET /api/config/download-data', { as: alice, status: 200, contentType: /^application\/json/ })).text) as { lifeErpScales: unknown[] };
    expect(download.lifeErpScales).toEqual([]);
  });

  it('dates areas and metrics by hand or from a life era, and moves them with the era', async () => {
    const { alice, bob } = context;
    const era = (await call('POST /api/life-eras', { as: alice, json: { name: 'Company X', startDate: '2019-03-01', endDate: '2021-08-31' }, status: 201 })).body as { id: number };
    const work = await areaOf(alice, 'Work', { eraId: era.id });
    expect(work).toMatchObject({ startsOn: '2019-03-01', endsOn: '2021-08-31', eraId: era.id });
    await call('POST /api/life/areas', { as: bob, json: { name: 'Work', eraId: era.id }, status: 404, code: 'LIFE_ERA_NOT_FOUND' });
    await call('POST /api/life/areas', { as: alice, json: { name: 'Back', startsOn: '2026-02-01', endsOn: '2026-01-01' }, status: 400, code: 'LIFE_DATES_INVALID' });
    const commute = await metricIn(alice, work.id, { name: 'Commute', type: 'number', frequency: 'month', startsOn: '2020-01-01', endsOn: null });
    expect(commute).toMatchObject({ startsOn: '2020-01-01', endsOn: null, eraId: null });

    await call('PATCH /api/life-eras/{id}', { as: alice, params: { id: era.id }, json: { endDate: '2022-02-28' }, status: 200 });
    const moved = (await call('GET /api/life/areas/{id}', { as: alice, params: { id: work.id }, status: 200 })).body as { area: { endsOn: string } };
    expect(moved.area.endsOn).toBe('2022-02-28');
    await call('PATCH /api/life/areas/{id}', { as: alice, params: { id: work.id }, json: { eraId: null, endsOn: null }, status: 200 });
    const own = (await call('GET /api/life/areas/{id}', { as: alice, params: { id: work.id }, status: 200 })).body as { area: object };
    expect(own.area).toMatchObject({ startsOn: '2019-03-01', endsOn: null, eraId: null });
  });

  it('redefines a metric as its successor under the same name, keeping the old one with its values', async () => {
    const { alice, bob } = context;
    const area = await areaOf(alice, 'Life');
    const old = await metricIn(alice, area.id, { name: 'Happiness', type: 'rating', frequency: 'month', minValue: 1, maxValue: 10 });
    await call('PUT /api/life/metrics/{id}/values/{period}', { as: alice, params: { id: old.id, period: '2026-01' }, json: { value: 8 }, status: 200 });
    const successor = { name: 'Happiness', type: 'rating', frequency: 'week', startsOn: '2026-03-02' };
    await call('POST /api/life/metrics/{id}/successor', { as: bob, params: { id: old.id }, json: successor, status: 404, code: 'LIFE_METRIC_NOT_FOUND' });
    await call('POST /api/life/metrics/{id}/successor', { as: alice, params: { id: old.id }, json: { ...successor, startsOn: null }, status: 400, code: 'VALIDATION_FAILED' });

    const result = (await call('POST /api/life/metrics/{id}/successor', { as: alice, params: { id: old.id }, json: successor, status: 201 })).body as {
      predecessor: Metric & { archived: boolean; replacedByMetricId: number }; successor: Metric & { replacesMetricId: number };
    };
    expect(result.predecessor).toMatchObject({ archived: true, endsOn: '2026-03-01', maxValue: 10, valueCount: 1 });
    expect(result.successor).toMatchObject({ name: 'Happiness', frequency: 'week', maxValue: 5, startsOn: '2026-03-02', replacesMetricId: old.id });
    expect(result.predecessor.replacedByMetricId).toBe(result.successor.id);
    await call('POST /api/life/metrics/{id}/successor', { as: alice, params: { id: old.id }, json: successor, status: 409, code: 'LIFE_METRIC_ARCHIVED' });
    await call('PUT /api/life/metrics/{id}/values/{period}', { as: alice, params: { id: old.id, period: '2026-02' }, json: { value: 7 }, status: 409, code: 'LIFE_METRIC_ARCHIVED' });
    await call('PATCH /api/life/metrics/{id}', { as: alice, params: { id: old.id }, json: { archived: false }, status: 409, code: 'LIFE_METRIC_NAME_TAKEN' });

    const download = JSON.parse((await call('GET /api/config/download-data', { as: alice, status: 200, contentType: /^application\/json/ })).text) as {
      lifeErp: Array<{ name: string; metrics: Array<Record<string, unknown>> }>;
    };
    const metrics = download.lifeErp.find((item) => item.name === 'Life')!.metrics;
    expect(metrics.map((metric) => [metric.name, metric.replacesMetricId, metric.startsOn, metric.endsOn])).toEqual([
      ['Happiness', null, null, '2026-03-01'],
      ['Happiness', old.id, '2026-03-02', null],
    ]);
  });
});
