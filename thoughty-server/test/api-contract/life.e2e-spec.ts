import { describeContract } from './contract-suite';
import type { ApiErrorCode } from '@/common/errors';
import type { ContractUser } from './contract-client';

interface Area { id: number; name: string; position: number; archived: boolean; metricCount: number }
interface Metric { id: number; name: string; valueCount: number; subAreaId: number | null; archived: boolean; minValue: number | null; maxValue: number | null }

/** Life ERP over HTTP (ADR 0029): alice tracks her areas of life; bob is another writer, who never reaches them. */
describeContract('life', (context) => {
  const call: typeof context.client.call = (operation, options) => context.client.call(operation, options);
  const areaOf = async (as: ContractUser, name: string) =>
    (await call('POST /api/life/areas', { as, json: { name, icon: '🏃', color: '#2a9d8f' }, status: 201 })).body as Area;

  afterEach(() => {
    delete process.env.FEATURE_FLAGS;
  });

  it('adds, orders, renames, archives and deletes areas and their sub-areas, each writer’s own', async () => {
    const { alice, bob } = context;
    const health = await areaOf(alice, 'Health');
    expect(health).toMatchObject({ name: 'Health', icon: '🏃', color: '#2A9D8F', position: 0, archived: false, metricCount: 0 });
    const work = await areaOf(alice, 'Work');
    await call('POST /api/life/areas', { as: alice, json: { name: 'health' }, status: 409, code: 'LIFE_AREA_NAME_TAKEN' });
    await call('POST /api/life/areas', { as: alice, json: { name: '' }, status: 400, code: 'VALIDATION_FAILED' });

    const ordered = await call('PUT /api/life/areas/order', { as: alice, json: { ids: [work.id, health.id] }, status: 200 });
    expect((ordered.body as { areas: Area[] }).areas.map((area) => area.name)).toEqual(['Work', 'Health']);
    await call('PUT /api/life/areas/order', { as: alice, json: { ids: [work.id] }, status: 400, code: 'LIFE_ORDER_INVALID' });

    const renamed = await call('PATCH /api/life/areas/{id}', { as: alice, params: { id: work.id }, json: { name: 'Career', archived: true }, status: 200 });
    expect(renamed.body).toMatchObject({ name: 'Career', archived: true });
    await call('PATCH /api/life/areas/{id}', { as: bob, params: { id: work.id }, json: { name: 'Mine' }, status: 404, code: 'LIFE_AREA_NOT_FOUND' });
    await call('GET /api/life/areas/{id}', { as: bob, params: { id: health.id }, status: 404, code: 'LIFE_AREA_NOT_FOUND' });
    expect((await call('GET /api/life/areas', { as: bob, status: 200 })).body).toEqual({ areas: [], limit: 50 });

    const sleep = await call('POST /api/life/areas/{id}/sub-areas', { as: alice, params: { id: health.id }, json: { name: 'Sleep' }, status: 201 });
    const sleepId = (sleep.body as { id: number }).id;
    await call('POST /api/life/areas/{id}/sub-areas', { as: alice, params: { id: health.id }, json: { name: 'sleep' }, status: 409, code: 'LIFE_SUB_AREA_NAME_TAKEN' });
    await call('PATCH /api/life/sub-areas/{id}', { as: alice, params: { id: sleepId }, json: { name: 'Rest' }, status: 200 });
    await call('PATCH /api/life/sub-areas/{id}', { as: bob, params: { id: sleepId }, json: { name: 'Mine' }, status: 404, code: 'LIFE_SUB_AREA_NOT_FOUND' });
    const detail = await call('GET /api/life/areas/{id}', { as: alice, params: { id: health.id }, status: 200 });
    expect(detail.body).toMatchObject({ area: { name: 'Health' }, subAreas: [{ name: 'Rest' }], metrics: [], limits: { subAreas: 20, metrics: 100 } });
    await call('DELETE /api/life/sub-areas/{id}', { as: alice, params: { id: sleepId }, status: 200 });

    await call('DELETE /api/life/areas/{id}', { as: bob, params: { id: work.id }, status: 404, code: 'LIFE_AREA_NOT_FOUND' });
    await call('DELETE /api/life/areas/{id}', { as: alice, params: { id: work.id }, status: 200 });
    expect(((await call('GET /api/life/areas', { as: alice, status: 200 })).body as { areas: Area[] }).areas.map((area) => area.name)).toEqual(['Health']);
  });

  it('defines metrics and records their values, keeping no data, zero and not applicable apart', async () => {
    const { alice, bob } = context;
    const health = await areaOf(alice, 'Body');
    const mood = (await call('POST /api/life/areas/{id}/metrics', {
      as: alice,
      params: { id: health.id },
      json: { name: 'Mood', type: 'rating', frequency: 'month', labels: [{ value: 5, label: 'Excellent' }], helpText: '5 = great' },
      status: 201,
    })).body as Metric;
    expect(mood).toMatchObject({ minValue: 1, maxValue: 5, direction: 'higher', labels: [{ value: 5, label: 'Excellent' }] });
    const weight = (await call('POST /api/life/areas/{id}/metrics', {
      as: alice, params: { id: health.id }, json: { name: 'Weight', type: 'number', frequency: 'year', unit: 'kg', minValue: 0 }, status: 201,
    })).body as Metric;
    await call('POST /api/life/areas/{id}/metrics', {
      as: alice, params: { id: health.id }, json: { name: 'Stress', type: 'rating', frequency: 'month', minValue: 5, maxValue: 1 }, status: 400, code: 'LIFE_METRIC_SCALE_INVALID',
    });
    await call('POST /api/life/areas/{id}/metrics', {
      as: alice, params: { id: health.id }, json: { name: 'Steps', type: 'number', frequency: 'hour' }, status: 400, code: 'VALIDATION_FAILED',
    });

    const put = (id: number, period: string, json: object, status = 200) =>
      call('PUT /api/life/metrics/{id}/values/{period}', { as: alice, params: { id, period }, json, status });
    expect((await put(mood.id, '2026-03', { value: 4 })).body).toEqual({ metricId: mood.id, period: '2026-03', value: 4, text: null, notApplicable: false, counted: false });
    // A marker typed beside the value (`4 | met Sam`), trimmed; never on its own, nor past 100 characters
    expect((await put(mood.id, '2026-03', { value: 4, marker: '  met Sam ' })).body).toEqual({
      metricId: mood.id, period: '2026-03', value: 4, text: null, notApplicable: false, marker: 'met Sam', counted: false,
    });
    await call('PUT /api/life/metrics/{id}/values/{period}', { as: alice, params: { id: mood.id, period: '2026-05' }, json: { marker: 'moved' }, status: 400, code: 'VALIDATION_FAILED' });
    await call('PUT /api/life/metrics/{id}/values/{period}', { as: alice, params: { id: mood.id, period: '2026-05' }, json: { value: 3, marker: 'x'.repeat(101) }, status: 400, code: 'VALIDATION_FAILED' });
    await put(mood.id, '2026-04', { notApplicable: true });
    await put(weight.id, '2026', { value: 0 });
    await call('PUT /api/life/metrics/{id}/values/{period}', { as: alice, params: { id: mood.id, period: '2026-05' }, json: { value: 9 }, status: 400, code: 'LIFE_VALUE_OUT_OF_RANGE' });
    await call('PUT /api/life/metrics/{id}/values/{period}', { as: alice, params: { id: weight.id, period: '2026-05' }, json: { value: 9 }, status: 400, code: 'LIFE_PERIOD_INVALID' });
    await call('PUT /api/life/metrics/{id}/values/{period}', { as: bob, params: { id: mood.id, period: '2026-05' }, json: { value: 3 }, status: 404, code: 'LIFE_METRIC_NOT_FOUND' });
    await call('DELETE /api/life/metrics/{id}/values/{period}', { as: alice, params: { id: mood.id, period: '2026-04' }, status: 200 });

    const listed = await call('GET /api/life/areas/{id}/values', { as: alice, params: { id: health.id }, status: 200 });
    expect(listed.body).toEqual({
      values: [
        { metricId: mood.id, period: '2026-03', value: 4, text: null, notApplicable: false, marker: 'met Sam', counted: false },
        { metricId: weight.id, period: '2026', value: 0, text: null, notApplicable: false, counted: false },
      ],
    });

    await call('PATCH /api/life/metrics/{id}', { as: alice, params: { id: mood.id }, json: { frequency: 'year' }, status: 409, code: 'LIFE_METRIC_HAS_VALUES' });
    await call('PATCH /api/life/metrics/{id}', { as: alice, params: { id: mood.id }, json: { minValue: 5, maxValue: 10 }, status: 409, code: 'LIFE_METRIC_VALUES_OUT_OF_RANGE' });
    const archived = await call('PATCH /api/life/metrics/{id}', { as: alice, params: { id: mood.id }, json: { name: 'Happiness', archived: true }, status: 200 });
    expect(archived.body).toMatchObject({ name: 'Happiness', archived: true, valueCount: 1 });
    await call('PUT /api/life/metrics/{id}/values/{period}', { as: alice, params: { id: mood.id, period: '2026-06' }, json: { value: 3 }, status: 409, code: 'LIFE_METRIC_ARCHIVED' });

    const reordered = await call('PUT /api/life/areas/{id}/metrics/order', { as: alice, params: { id: health.id }, json: { ids: [weight.id, mood.id] }, status: 200 });
    expect((reordered.body as { metrics: Metric[] }).metrics.map((metric) => metric.name)).toEqual(['Weight', 'Happiness']);
    await call('DELETE /api/life/metrics/{id}', { as: bob, params: { id: weight.id }, status: 404, code: 'LIFE_METRIC_NOT_FOUND' });
    await call('DELETE /api/life/metrics/{id}', { as: alice, params: { id: weight.id }, status: 200 });

    // In the data download with the rest of the account
    const download = await call('GET /api/config/download-data', { as: alice, status: 200, contentType: /^application\/json/ });
    const downloaded = (download.body as { lifeErp: Array<{ name: string; metrics: unknown[] }> }).lifeErp.find((item) => item.name === 'Body');
    expect(downloaded?.metrics).toEqual([
      expect.objectContaining({ name: 'Happiness', archivedAt: expect.any(String), values: [{ periodStart: '2026-03-01', value: 4, text: null, notApplicable: false, marker: 'met Sam', coverage: null, updatedAt: expect.any(String) }] }),
    ]);
  });

  it('records durations, yes or no, choices, how often, trends and texts by day, week, quarter and year', async () => {
    const { alice } = context;
    const area = await areaOf(alice, 'Training');
    const metric = async (json: object) => (await call('POST /api/life/areas/{id}/metrics', { as: alice, params: { id: area.id }, json, status: 201 })).body as Metric;
    const sleep = await metric({ name: 'Sleep', type: 'duration', frequency: 'day', unit: 'hours', maxValue: 24 });
    const gym = await metric({ name: 'Gym', type: 'boolean', frequency: 'day' });
    const program = await metric({ name: 'Program', type: 'choice', frequency: 'week', labels: [{ value: 1, label: 'Push' }, { value: 2, label: 'Pull' }] });
    const rest = await metric({ name: 'Rest', type: 'frequency', frequency: 'quarter' });
    const form = await metric({ name: 'Form', type: 'trend', frequency: 'year' });
    const notes = await metric({ name: 'Notes', type: 'text', frequency: 'week' });
    expect([gym, rest, form].map((item) => [item.minValue, item.maxValue])).toEqual([[0, 1], [0, 4], [-2, 2]]);
    await call('POST /api/life/areas/{id}/metrics', {
      as: alice, params: { id: area.id }, json: { name: 'Mode', type: 'choice', frequency: 'month', labels: [{ value: 1, label: 'Solo' }] }, status: 400, code: 'LIFE_METRIC_SCALE_INVALID',
    });

    const put = (id: number, period: string, json: object, status = 200, code?: ApiErrorCode) =>
      call('PUT /api/life/metrics/{id}/values/{period}', { as: alice, params: { id, period }, json, status, code });
    await put(sleep.id, '2026-03-05', { value: 7.5 });
    await put(gym.id, '2026-03-05', { value: 1 });
    await put(program.id, '2026-03-02', { value: 2 });
    await put(rest.id, '2026-Q1', { value: 3 });
    await put(form.id, '2026', { value: -1 });
    expect((await put(notes.id, '2026-03-02', { text: ' Deload week ' })).body).toMatchObject({ period: '2026-03-02', value: null, text: 'Deload week' });
    await put(program.id, '2026-03-04', { value: 1 }, 400, 'LIFE_PERIOD_INVALID');
    await put(program.id, '2026-03-09', { value: 7 }, 400, 'LIFE_VALUE_OUT_OF_RANGE');
    await put(notes.id, '2026-03-09', { value: 7 }, 400, 'LIFE_VALUE_OUT_OF_RANGE');
    await put(rest.id, '2026-Q5', { value: 1 }, 400, 'LIFE_PERIOD_INVALID');

    const listed = (await call('GET /api/life/areas/{id}/values', { as: alice, params: { id: area.id }, status: 200 })).body as { values: Array<{ period: string; value: number | null; text: string | null }> };
    expect(listed.values.map((value) => [value.period, value.value, value.text])).toEqual([
      ['2026-03-05', 7.5, null], ['2026-03-05', 1, null], ['2026-03-02', 2, null], ['2026-Q1', 3, null], ['2026', -1, null], ['2026-03-02', null, 'Deload week'],
    ]);
    await call('PATCH /api/life/metrics/{id}', { as: alice, params: { id: program.id }, json: { labels: [{ value: 1, label: 'Push' }, { value: 3, label: 'Legs' }] }, status: 409, code: 'LIFE_METRIC_VALUES_OUT_OF_RANGE' });

    const download = await call('GET /api/config/download-data', { as: alice, status: 200, contentType: /^application\/json/ });
    const metrics = (download.body as { lifeErp: Array<{ name: string; metrics: Array<{ name: string; values: unknown[] }> }> }).lifeErp
      .find((item) => item.name === 'Training')?.metrics ?? [];
    expect(metrics.find((item) => item.name === 'Program')?.values).toEqual([expect.objectContaining({ periodStart: '2026-03-02', value: 2, text: null })]);
    expect(metrics.find((item) => item.name === 'Notes')?.values).toEqual([expect.objectContaining({ periodStart: '2026-03-02', value: null, text: 'Deload week' })]);
  });

  it('offers setup templates in the writer’s language, applies a choice by merging and takes it back', async () => {
    const { alice, bob } = context;
    const catalogue = (await call('GET /api/life/templates', { as: alice, query: { language: 'fr' }, status: 200 })).body as {
      areas: Array<{ key: string; name: string; metrics: Array<{ key: string; name: string }> }>;
      templates: Array<{ key: string; areas: Array<{ key: string; metrics: string[] }> }>;
    };
    expect(catalogue.areas[0]).toMatchObject({ key: 'life', name: 'Vie', metrics: expect.arrayContaining([expect.objectContaining({ key: 'happiness', name: 'Bonheur' })]) });
    await call('GET /api/life/templates', { as: alice, query: { language: 'de' }, status: 400, code: 'VALIDATION_FAILED' });
    await call('POST /api/config', { as: bob, json: { lifeCurrency: 'US $' }, status: 400, code: 'VALIDATION_FAILED' });
    await call('POST /api/config', { as: bob, json: { lifeCurrency: 'CHF' }, status: 200 });
    const priced = (await call('GET /api/life/templates', { as: bob, query: { language: 'fr' }, status: 200 })).body as typeof catalogue & { areas: Array<{ key: string; metrics: Array<{ key: string; unit: string | null }> }> };
    expect(priced.areas.find((area) => area.key === 'finances')?.metrics.find((metric) => metric.key === 'income')).toMatchObject({ unit: 'CHF' });
    await call('POST /api/config', { as: bob, json: { lifeCurrency: '' }, status: 200 });
    const lifeBasics = catalogue.templates.find((template) => template.key === 'life-basics')!.areas;

    const mine = await areaOf(alice, 'vie');
    const applied = await call('POST /api/life/templates/apply', {
      as: alice, json: { language: 'fr', areas: [...lifeBasics, { key: 'work', metrics: [], newMetrics: [{ name: 'Trajets', type: 'number', frequency: 'month' }] }] }, status: 200,
    });
    const added = applied.body as { areaIds: number[]; subAreaIds: number[]; metricIds: number[]; scaleIds: number[]; logIds: number[]; keptAreas: number; keptMetrics: number };
    expect(added).toMatchObject({ keptAreas: 1, keptMetrics: 0, subAreaIds: [expect.any(Number)] });
    expect(added.areaIds).toHaveLength(1);
    expect(added.metricIds).toHaveLength(3);
    // The ratings' shared scales join the writer's scale presets
    expect(added.scaleIds).toHaveLength(2);
    const scales = ((await call('GET /api/life/scales', { as: alice, status: 200 })).body as { scales: Array<{ name: string; metricCount: number }> }).scales;
    expect(scales.map((scale) => [scale.name, scale.metricCount])).toEqual([['Espoir', 1], ['Qualité', 1]]);
    const created = { areaIds: added.areaIds, subAreaIds: added.subAreaIds, metricIds: added.metricIds, scaleIds: added.scaleIds, logIds: added.logIds };
    const names = ((await call('GET /api/life/areas', { as: alice, status: 200 })).body as { areas: Area[] }).areas.map((area) => [area.name, area.metricCount]);
    expect(names.slice(-2)).toEqual([['vie', 2], ['Travail', 1]]);
    expect(((await call('GET /api/life/areas', { as: bob, status: 200 })).body as { areas: Area[] }).areas).toEqual([]);
    await call('POST /api/life/templates/apply', { as: alice, json: { language: 'fr', areas: [{ key: 'pets', metrics: [] }] }, status: 400, code: 'LIFE_TEMPLATE_UNKNOWN' });

    await expect(call('POST /api/life/templates/undo', { as: bob, json: created, status: 200 }).then((response) => response.body))
      .resolves.toEqual({ removedAreas: 0, removedSubAreas: 0, removedMetrics: 0, removedScales: 0, removedLogs: 0, keptMetrics: 0, keptLogs: 0 });
    const undone = await call('POST /api/life/templates/undo', { as: alice, json: created, status: 200 });
    expect(undone.body).toEqual({ removedAreas: 1, removedSubAreas: 1, removedMetrics: 3, removedScales: 2, removedLogs: 0, keptMetrics: 0, keptLogs: 0 });
    const left = ((await call('GET /api/life/areas', { as: alice, status: 200 })).body as { areas: Area[] }).areas;
    expect(left.at(-1)).toMatchObject({ id: mine.id, metricCount: 0 });
    expect(left.map((area) => area.name)).not.toContain('Travail');
  });

  it('needs a signed-in writer', async () => {
    await call('GET /api/life/areas', { status: 401, code: 'UNAUTHORIZED' });
    await call('POST /api/life/areas', { json: { name: 'Health' }, status: 401, code: 'UNAUTHORIZED' });
    await call('PUT /api/life/metrics/{id}/values/{period}', { params: { id: 1, period: '2026-01' }, json: { value: 1 }, status: 401, code: 'UNAUTHORIZED' });
    await call('GET /api/life/templates', { status: 401, code: 'UNAUTHORIZED' });
    await call('POST /api/life/templates/undo', { json: { areaIds: [], subAreaIds: [], metricIds: [], scaleIds: [], logIds: [] }, status: 401, code: 'UNAUTHORIZED' });
    await call('GET /api/life/scales', { status: 401, code: 'UNAUTHORIZED' });
    await call('POST /api/life/metrics/{id}/successor', { params: { id: 1 }, json: { name: 'Mood', type: 'rating', frequency: 'month', startsOn: '2026-03-01' }, status: 401, code: 'UNAUTHORIZED' });
  });

  it('refuses every route while lifeErp is off, and keeps what was recorded', async () => {
    const { alice } = context;
    const area = await areaOf(alice, 'Kept');
    process.env.FEATURE_FLAGS = 'lifeErp=false';
    await call('GET /api/life/areas', { as: alice, status: 503, code: 'FEATURE_DISABLED' });
    await call('POST /api/life/areas', { as: alice, json: { name: 'New' }, status: 503, code: 'FEATURE_DISABLED' });
    await call('POST /api/life/templates/apply', { as: alice, json: { language: 'en', areas: [{ key: 'life', metrics: [] }] }, status: 503, code: 'FEATURE_DISABLED' });
    delete process.env.FEATURE_FLAGS;
    expect(((await call('GET /api/life/areas', { as: alice, status: 200 })).body as { areas: Area[] }).areas.map((item) => item.id)).toContain(area.id);
  });
});
