import { describeContract } from './contract-suite';
import type { ContractUser } from './contract-client';

interface Area { id: number; name: string; position: number; archived: boolean; metricCount: number }
interface Metric { id: number; name: string; valueCount: number; subAreaId: number | null; archived: boolean }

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
      as: alice, params: { id: health.id }, json: { name: 'Steps', type: 'number', frequency: 'week' }, status: 400, code: 'VALIDATION_FAILED',
    });

    const put = (id: number, period: string, json: object, status = 200) =>
      call('PUT /api/life/metrics/{id}/values/{period}', { as: alice, params: { id, period }, json, status });
    expect((await put(mood.id, '2026-03', { value: 4 })).body).toEqual({ metricId: mood.id, period: '2026-03', value: 4, notApplicable: false });
    await put(mood.id, '2026-04', { notApplicable: true });
    await put(weight.id, '2026', { value: 0 });
    await call('PUT /api/life/metrics/{id}/values/{period}', { as: alice, params: { id: mood.id, period: '2026-05' }, json: { value: 9 }, status: 400, code: 'LIFE_VALUE_OUT_OF_RANGE' });
    await call('PUT /api/life/metrics/{id}/values/{period}', { as: alice, params: { id: weight.id, period: '2026-05' }, json: { value: 9 }, status: 400, code: 'LIFE_PERIOD_INVALID' });
    await call('PUT /api/life/metrics/{id}/values/{period}', { as: bob, params: { id: mood.id, period: '2026-05' }, json: { value: 3 }, status: 404, code: 'LIFE_METRIC_NOT_FOUND' });
    await call('DELETE /api/life/metrics/{id}/values/{period}', { as: alice, params: { id: mood.id, period: '2026-04' }, status: 200 });

    const listed = await call('GET /api/life/areas/{id}/values', { as: alice, params: { id: health.id }, status: 200 });
    expect(listed.body).toEqual({
      values: [
        { metricId: mood.id, period: '2026-03', value: 4, notApplicable: false },
        { metricId: weight.id, period: '2026', value: 0, notApplicable: false },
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
      expect.objectContaining({ name: 'Happiness', archivedAt: expect.any(String), values: [{ periodStart: '2026-03-01', value: 4, notApplicable: false, updatedAt: expect.any(String) }] }),
    ]);
  });

  it('needs a signed-in writer', async () => {
    await call('GET /api/life/areas', { status: 401, code: 'UNAUTHORIZED' });
    await call('POST /api/life/areas', { json: { name: 'Health' }, status: 401, code: 'UNAUTHORIZED' });
    await call('PUT /api/life/metrics/{id}/values/{period}', { params: { id: 1, period: '2026-01' }, json: { value: 1 }, status: 401, code: 'UNAUTHORIZED' });
  });

  it('refuses every route while lifeErp is off, and keeps what was recorded', async () => {
    const { alice } = context;
    const area = await areaOf(alice, 'Kept');
    process.env.FEATURE_FLAGS = 'lifeErp=false';
    await call('GET /api/life/areas', { as: alice, status: 503, code: 'FEATURE_DISABLED' });
    await call('POST /api/life/areas', { as: alice, json: { name: 'New' }, status: 503, code: 'FEATURE_DISABLED' });
    delete process.env.FEATURE_FLAGS;
    expect(((await call('GET /api/life/areas', { as: alice, status: 200 })).body as { areas: Area[] }).areas.map((item) => item.id)).toContain(area.id);
  });
});
