import { describeContract } from './contract-suite';
import { createEntry } from './contract-fixtures';

interface Value { metricId: number; period: string; value: number | null; counted: boolean }
interface Metric { id: number; type: string; checkIn: boolean; counterTags: string[]; counterPersonIds: number[]; counterGroups: string[] }

/** Life ERP slice 8 over HTTP (ADR 0029): counters, entries about log items and the check-in's reflections; bob never reaches alice's. */
describeContract('life-counters', (context) => {
  const call: typeof context.client.call = (operation, options) => context.client.call(operation, options);

  it('counts tagged entries per period, links entries to log items and keeps a check-in’s reflection', async () => {
    const { alice, bob } = context;
    const area = (await call('POST /api/life/areas', { as: alice, json: { name: 'Socials' }, status: 201 })).body as { id: number };
    await call('POST /api/life/areas/{id}/metrics', { as: alice, params: { id: area.id }, json: { name: 'Seen', type: 'counter', frequency: 'month' }, status: 400, code: 'LIFE_COUNTER_SOURCE_REQUIRED' });
    await call('POST /api/life/areas/{id}/metrics', { as: alice, params: { id: area.id }, json: { name: 'Seen', type: 'counter', frequency: 'month', counterPersonIds: [999999] }, status: 404, code: 'PERSON_NOT_FOUND' });
    await call('POST /api/life/areas/{id}/metrics', { as: alice, params: { id: area.id }, json: { name: 'Mood', type: 'rating', frequency: 'month', counterTags: ['x'] }, status: 400, code: 'LIFE_METRIC_SCALE_INVALID' });
    const counter = (await call('POST /api/life/areas/{id}/metrics', {
      as: alice, params: { id: area.id }, json: { name: 'Friend events', type: 'counter', frequency: 'month', counterTags: [' friends '], counterGroups: ['Family'] }, status: 201,
    })).body as Metric;
    expect(counter).toMatchObject({ type: 'counter', checkIn: false, counterTags: ['friends'], counterPersonIds: [], counterGroups: ['Family'] });

    await createEntry(context, alice, { text: 'Dinner with friends', tags: ['friends'], date: '2026-03-04' });
    await createEntry(context, alice, { text: 'Work', tags: ['work'], date: '2026-04-02' });
    const values = (await call('GET /api/life/areas/{id}/values', { as: alice, params: { id: area.id }, status: 200 })).body as { values: Value[] };
    expect(values.values.map((value) => [value.period, value.value, value.counted])).toEqual([['2026-03', 1, true], ['2026-04', 0, true]]);
    await call('PUT /api/life/metrics/{id}/values/{period}', { as: alice, params: { id: counter.id, period: '2026-03' }, json: { value: 4 }, status: 409, code: 'LIFE_COUNTER_COUNTED' });
    const typed = (await call('PUT /api/life/metrics/{id}/values/{period}', { as: alice, params: { id: counter.id, period: '2019-03' }, json: { value: 4 }, status: 200 })).body as Value;
    expect(typed).toMatchObject({ period: '2019-03', value: 4, counted: false });

    const log = (await call('POST /api/life/areas/{id}/logs', { as: alice, params: { id: area.id }, json: { name: 'Trips' }, status: 201 })).body as { id: number };
    const item = (await call('POST /api/life/logs/{id}/items', { as: alice, params: { id: log.id }, json: { title: 'Lisbon', occurredOn: '2026-05-01', endedOn: '2026-05-04' }, status: 201 })).body as { id: number };
    const story = await createEntry(context, alice, { text: 'The trip to Lisbon', date: '2026-05-02' });
    const link = (await call('POST /api/life/log-items/{id}/entry-links', { as: alice, params: { id: item.id }, json: { entryId: story }, status: 201 })).body as { id: number };
    expect(link).toMatchObject({ entryId: story, metricId: null, period: null, logItemId: item.id, logItemTitle: 'Lisbon', logName: 'Trips' });
    await call('POST /api/life/log-items/{id}/entry-links', { as: bob, params: { id: item.id }, json: { entryId: story }, status: 404, code: 'LIFE_LOG_ITEM_NOT_FOUND' });
    const during = (await call('GET /api/life/log-items/{id}/entries', { as: alice, params: { id: item.id }, query: { limit: '5' }, status: 200 })).body as { entries: { id: number }[]; hasMore: boolean };
    expect(during.entries.map((entry) => entry.id)).toEqual([story]);
    await call('GET /api/life/log-items/{id}/entries', { as: bob, params: { id: item.id }, status: 404, code: 'LIFE_LOG_ITEM_NOT_FOUND' });

    const reflection = (await call('POST /api/life/check-in/reflections', { as: alice, json: { day: '2026-05-31', entryId: story }, status: 201 })).body as { id: number; day: string };
    expect(reflection).toMatchObject({ day: '2026-05-31', entryId: story });
    await call('POST /api/life/check-in/reflections', { as: bob, json: { day: '2026-05-31', entryId: story }, status: 404, code: 'ENTRY_NOT_FOUND' });
    const checkIn = (await call('GET /api/life/check-in', { as: alice, query: { today: '2026-05-31' }, status: 200 })).body as { reflections: { id: number }[] };
    expect(checkIn.reflections.map((each) => each.id)).toEqual([reflection.id]);

    const download = JSON.parse((await call('GET /api/config/download-data', { as: alice, status: 200, contentType: /^application\/json/ })).text) as {
      lifeErp: { metrics: { counterTags: string[] }[]; logs: { items: { notes: { entryId: number }[] }[] }[] }[];
      lifeCheckInReflections: { entryId: number }[];
    };
    expect(download.lifeErp[0].metrics[0].counterTags).toEqual(['friends']);
    expect(download.lifeErp[0].logs[0].items[0].notes).toEqual([expect.objectContaining({ entryId: story })]);
    expect(download.lifeCheckInReflections).toEqual([expect.objectContaining({ entryId: story })]);

    await call('DELETE /api/life/check-in/reflections/{id}', { as: bob, params: { id: reflection.id }, status: 404, code: 'LIFE_REFLECTION_NOT_FOUND' });
    await call('DELETE /api/life/check-in/reflections/{id}', { as: alice, params: { id: reflection.id }, status: 200 });
    await call('DELETE /api/life/entry-links/{id}', { as: alice, params: { id: link.id }, status: 200 });
  });
});
