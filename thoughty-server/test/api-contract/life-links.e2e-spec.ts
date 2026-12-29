import { describeContract } from './contract-suite';
import { createEntry, defaultDiaryId } from './contract-fixtures';

interface Link { id: number; entryId: number; metricName: string; period: string; areaName: string }
interface Metric { id: number; name: string; checkIn: boolean }

/** Life ERP's links to the journal and the check-in over HTTP (ADR 0029, slice 7): alice's own; bob never reaches them. */
describeContract('life-links', (context) => {
  const call: typeof context.client.call = (operation, options) => context.client.call(operation, options);

  it('links an area to a diary and tags, notes on values to entries, and serves the check-in with its reminder', async () => {
    const { alice, bob } = context;
    const diaryId = await defaultDiaryId(context, alice);
    const area = (await call('POST /api/life/areas', { as: alice, json: { name: 'Health', diaryId, tags: [' sport ', 'sport'] }, status: 201 })).body as { id: number; tags: string[] };
    expect(area.tags).toEqual(['sport']);
    await call('PATCH /api/life/areas/{id}', { as: alice, params: { id: area.id }, json: { diaryId: await defaultDiaryId(context, bob) }, status: 404, code: 'DIARY_NOT_FOUND' });
    const walk = await createEntry(context, alice, { text: 'A long walk to the lighthouse', title: 'Walk', tags: ['sport'], date: '2026-03-04' });
    const entries = (await call('GET /api/life/areas/{id}/entries', { as: alice, params: { id: area.id }, query: { limit: '5' }, status: 200 })).body as { entries: { id: number; excerpt: string }[]; hasMore: boolean };
    expect(entries).toEqual({ entries: [expect.objectContaining({ id: walk, excerpt: 'A long walk to the lighthouse' })], hasMore: false });
    await call('GET /api/life/areas/{id}/entries', { as: bob, params: { id: area.id }, status: 404, code: 'LIFE_AREA_NOT_FOUND' });

    const sleep = (await call('POST /api/life/areas/{id}/metrics', { as: alice, params: { id: area.id }, json: { name: 'Sleep', type: 'rating', frequency: 'month' }, status: 201 })).body as Metric;
    expect(sleep.checkIn).toBe(true);
    const link = (await call('POST /api/life/metrics/{id}/entry-links', { as: alice, params: { id: sleep.id }, json: { period: '2026-03', entryId: walk }, status: 201 })).body as Link;
    expect(link).toMatchObject({ entryId: walk, metricName: 'Sleep', period: '2026-03', areaName: 'Health' });
    const areaLink = (await call('POST /api/life/areas/{id}/entry-links', { as: alice, params: { id: area.id }, json: { frequency: 'month', period: '2026-03', entryId: walk }, status: 201 })).body as Link;
    expect(areaLink).toMatchObject({ entryId: walk, metricId: null, period: '2026-03', areaName: 'Health' });
    await call('POST /api/life/areas/{id}/entry-links', { as: bob, params: { id: area.id }, json: { frequency: 'month', period: '2026-03', entryId: walk }, status: 404, code: 'LIFE_AREA_NOT_FOUND' });
    await call('POST /api/life/metrics/{id}/entry-links', { as: alice, params: { id: sleep.id }, json: { period: '2026-03-04', entryId: walk }, status: 400, code: 'LIFE_PERIOD_INVALID' });
    await call('POST /api/life/metrics/{id}/entry-links', { as: bob, params: { id: sleep.id }, json: { period: '2026-03', entryId: walk }, status: 404, code: 'LIFE_METRIC_NOT_FOUND' });
    expect(((await call('GET /api/life/entry-links', { as: alice, status: 200 })).body as { links: Link[] }).links.map((item) => item.id).sort((a, b) => a - b)).toEqual([link.id, areaLink.id].sort((a, b) => a - b));
    expect(((await call('GET /api/life/entry-links', { as: bob, status: 200 })).body as { links: Link[] }).links).toEqual([]);
    await call('DELETE /api/life/entry-links/{id}', { as: alice, params: { id: areaLink.id }, status: 200 });

    const checkIn = (await call('GET /api/life/check-in', { as: alice, query: { today: '2026-03-31' }, status: 200 })).body as { metrics: Metric[]; links: Link[] };
    expect(checkIn.metrics.map((metric) => metric.name)).toEqual(['Sleep']);
    expect(checkIn.links).toHaveLength(1);
    await call('GET /api/life/check-in', { as: alice, query: { today: 'March' }, status: 400, code: 'VALIDATION_FAILED' });

    const download = JSON.parse((await call('GET /api/config/download-data', { as: alice, status: 200, contentType: /^application\/json/ })).text) as {
      lifeErp: { diaryId: number; tags: string[]; metrics: { notes: { entryId: number }[] }[] }[];
      lifeCheckInReminder: unknown;
    };
    expect(download.lifeErp[0]).toMatchObject({ diaryId, tags: ['sport'], metrics: [{ notes: [{ entryId: walk }] }] });
    expect(download.lifeCheckInReminder).toBeNull();

    await call('DELETE /api/life/entry-links/{id}', { as: bob, params: { id: link.id }, status: 404, code: 'LIFE_ENTRY_LINK_NOT_FOUND' });
    await call('DELETE /api/life/entry-links/{id}', { as: alice, params: { id: link.id }, status: 200 });

    const reminder = (await call('GET /api/life/check-in/reminder', { as: alice, status: 200 })).body as { enabled: boolean; deliveryHour: number };
    expect(reminder).toMatchObject({ enabled: false, deliveryHour: 19 });
    const saved = (await call('PUT /api/life/check-in/reminder', { as: alice, json: { enabled: true, push: false, deliveryHour: 8 }, status: 200 })).body;
    expect(saved).toMatchObject({ enabled: true, push: false, deliveryHour: 8, timeZone: 'Europe/Paris', nextSendAt: expect.any(String) });
    // The reminder follows the writer's time zone: it takes none of its own
    await call('PUT /api/life/check-in/reminder', { as: alice, json: { enabled: true, push: false, deliveryHour: 8, timeZone: 'Europe/Paris' }, status: 400, code: 'VALIDATION_FAILED' });
  });
});
