import { describeContract } from './contract-suite';

interface Change { metricId: number; period: string; before: { value: number | null } | null; after: { value: number | null; notApplicable: boolean } | null }
interface Refusal { metricId: number; period: string; code: string }

/** Life ERP slice 11 over HTTP: several periods recorded in one request and taken back; bob never reaches alice's metrics. */
describeContract('life-values-batch', (context) => {
  const call: typeof context.client.call = (operation, options) => context.client.call(operation, options);

  it('records a block of values, reports what it refuses, and takes it back with what each period held', async () => {
    const { alice, bob } = context;
    const area = ((await call('POST /api/life/areas', { as: alice, json: { name: 'Health' }, status: 201 })).body as { id: number }).id;
    const mood = ((await call('POST /api/life/areas/{id}/metrics', { as: alice, params: { id: area }, json: { name: 'Mood', type: 'rating', frequency: 'month' }, status: 201 })).body as { id: number }).id;
    await call('PUT /api/life/metrics/{id}/values/{period}', { as: alice, params: { id: mood, period: '2026-01' }, json: { value: 2 }, status: 200 });

    const answer = (await call('PUT /api/life/values', {
      as: alice,
      json: {
        cells: [
          { metricId: mood, period: '2026-01', value: 4, marker: ' flu ' },
          { metricId: mood, period: '2026-02', notApplicable: true },
          { metricId: mood, period: '2026-03', value: 9 },
          { metricId: mood, period: '2026-04', marker: 'alone' },
        ],
      },
      status: 200,
    })).body as { saved: Change[]; refused: Refusal[] };
    expect(answer.saved.map((cell) => [cell.period, cell.before?.value ?? null, cell.after])).toEqual([
      ['2026-01', 2, { value: 4, text: null, notApplicable: false, marker: 'flu' }],
      ['2026-02', null, { value: null, text: null, notApplicable: true }],
    ]);
    expect(answer.refused).toEqual([
      { metricId: mood, period: '2026-03', code: 'LIFE_VALUE_OUT_OF_RANGE' },
      { metricId: mood, period: '2026-04', code: 'VALIDATION_FAILED' },
    ]);

    // Another writer's metric is refused as not found, and nothing of it is written
    const theirs = (await call('PUT /api/life/values', { as: bob, json: { cells: [{ metricId: mood, period: '2026-04', value: 3 }] }, status: 200 })).body as { saved: Change[]; refused: Refusal[] };
    expect(theirs).toEqual({ saved: [], refused: [{ metricId: mood, period: '2026-04', code: 'LIFE_METRIC_NOT_FOUND' }] });
    await call('PUT /api/life/values', { as: alice, json: { cells: [] }, status: 400, code: 'VALIDATION_FAILED' });

    await call('PUT /api/life/values', { as: alice, json: { cells: answer.saved.map((cell) => ({ metricId: cell.metricId, period: cell.period, ...(cell.before ?? {}) })) }, status: 200 });
    const { values } = (await call('GET /api/life/areas/{id}/values', { as: alice, params: { id: area }, status: 200 })).body as { values: { period: string; value: number | null; marker?: string }[] };
    // Taken back, the period holds its value again, without the marker
    expect(values.map((value) => [value.period, value.value, value.marker])).toEqual([['2026-01', 2, undefined]]);
  });
});
