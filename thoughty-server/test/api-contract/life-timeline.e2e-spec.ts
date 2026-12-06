import { describeContract } from './contract-suite';
import { createEntry } from './contract-fixtures';

interface LifeEvent { id: number; entryId: number; date: string; title: string | null; excerpt: string; areaId: number | null; impact: number; photos: unknown[] }
interface Era { id: number; areaId: number | null; state: string | null }

/** Life ERP slice 14 over HTTP: entries marked as life events, and eras with an area and a state; bob never reaches alice's. */
describeContract('life-timeline', (context) => {
  const call: typeof context.client.call = (operation, options) => context.client.call(operation, options);

  it('marks entries as life events, gives eras an area and a state that formulas measure, and keeps them the writer’s', async () => {
    const { alice, bob } = context;
    const area = (await call('POST /api/life/areas', { as: alice, json: { name: 'Socials' }, status: 201 })).body as { id: number };
    const moved = await createEntry(context, alice, { text: 'The boxes are in', title: 'Moved to Lisbon', date: '2024-06-14' });
    const breakup = await createEntry(context, alice, { text: 'It ended today', date: '2021-03-02' });

    const marked = (await call('PUT /api/life/events/{entryId}', { as: alice, params: { entryId: moved }, json: { impact: 2, areaId: area.id }, status: 200 })).body as LifeEvent;
    expect(marked).toMatchObject({ entryId: moved, date: '2024-06-14', title: 'Moved to Lisbon', excerpt: 'The boxes are in', areaId: area.id, impact: 2, photos: [] });
    await call('PUT /api/life/events/{entryId}', { as: alice, params: { entryId: breakup }, json: { impact: -1 }, status: 200 });
    await call('PUT /api/life/events/{entryId}', { as: alice, params: { entryId: breakup }, json: { impact: 5 }, status: 400, code: 'VALIDATION_FAILED' });
    await call('PUT /api/life/events/{entryId}', { as: bob, params: { entryId: moved }, json: { impact: 1 }, status: 404, code: 'ENTRY_NOT_FOUND' });
    const bobsEntry = await createEntry(context, bob, { text: 'Mine' });
    await call('PUT /api/life/events/{entryId}', { as: bob, params: { entryId: bobsEntry }, json: { impact: 1, areaId: area.id }, status: 404, code: 'LIFE_AREA_NOT_FOUND' });

    const listed = (await call('GET /api/life/events', { as: alice, status: 200 })).body as { events: LifeEvent[]; limit: number };
    expect(listed.events.map((event) => [event.entryId, event.impact])).toEqual([[breakup, -1], [moved, 2]]);
    expect(listed.limit).toBe(2000);
    expect(((await call('GET /api/life/events', { as: bob, status: 200 })).body as { events: LifeEvent[] }).events).toEqual([]);
    await call('DELETE /api/life/events/{entryId}', { as: bob, params: { entryId: breakup }, status: 404, code: 'LIFE_EVENT_NOT_FOUND' });
    await call('DELETE /api/life/events/{entryId}', { as: alice, params: { entryId: breakup }, status: 200 });

    const era = (await call('POST /api/life-eras', {
      as: alice, json: { name: 'With Sam', startDate: '2018-05-01', areaId: area.id, state: ' In a relationship ' }, status: 201,
    })).body as Era;
    expect(era).toMatchObject({ areaId: area.id, state: 'In a relationship' });
    await call('PATCH /api/life-eras/{id}', { as: alice, params: { id: era.id }, json: { state: 'A "quote"' }, status: 400, code: 'VALIDATION_FAILED' });
    await call('POST /api/life-eras', { as: bob, json: { name: 'Mine', startDate: '2020-01-01', areaId: area.id }, status: 404, code: 'LIFE_AREA_NOT_FOUND' });
    const share = (await call('POST /api/life/areas/{id}/metrics', {
      as: alice, params: { id: area.id }, json: { name: 'Months together', type: 'formula', frequency: 'year', formula: 'share("In a relationship") * 12' }, status: 201,
    })).body as { formula: string };
    expect(share.formula).toBe('share("In a relationship") * 12');
    await call('POST /api/life/areas/{id}/metrics', {
      as: alice, params: { id: area.id }, json: { name: 'Wrong', type: 'formula', frequency: 'year', formula: '"Single" + 1' }, status: 400, code: 'LIFE_FORMULA_INVALID',
    });

    const download = JSON.parse((await call('GET /api/config/download-data', { as: alice, status: 200, contentType: /^application\/json/ })).text) as {
      lifeErpEvents: { entryId: number; areaId: number; impact: number }[];
      lifeEras: Era[];
    };
    expect(download.lifeErpEvents).toEqual([expect.objectContaining({ entryId: moved, areaId: area.id, impact: 2 })]);
    expect(download.lifeEras).toEqual([expect.objectContaining({ areaId: area.id, state: 'In a relationship' })]);
  });
});
