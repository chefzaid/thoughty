import { todayIso } from './contract-fixtures';
import { describeContract } from './contract-suite';

interface Item { yearsAgo: number; day: string; title: string; logName: string; occurredOn: string; endedOn: string | null }

/** Life ERP on this day over HTTP: the log items happening on this month and day in earlier years; bob never sees alice's. */
describeContract('life-on-this-day', (context) => {
  const call: typeof context.client.call = (operation, options) => context.client.call(operation, options);

  it('finds a trip of a year ago that holds today’s month and day, and nothing of this year or of another writer', async () => {
    const { alice, bob } = context;
    const today = todayIso();
    const yearAgo = `${Number(today.slice(0, 4)) - 1}${today.slice(4)}`;
    const area = (await call('POST /api/life/areas', { as: alice, json: { name: 'Travels' }, status: 201 })).body as { id: number };
    const trips = (await call('POST /api/life/areas/{id}/logs', { as: alice, params: { id: area.id }, json: { name: 'Trips' }, status: 201 })).body as { id: number };
    await call('POST /api/life/logs/{id}/items', { as: alice, params: { id: trips.id }, json: { title: 'Lisbon', occurredOn: yearAgo }, status: 201 });
    await call('POST /api/life/logs/{id}/items', { as: alice, params: { id: trips.id }, json: { title: 'Today', occurredOn: today }, status: 201 });

    const found = (await call('GET /api/life/on-this-day', { as: alice, query: { today }, status: 200 })).body as { items: Item[] };
    expect(found.items).toEqual([expect.objectContaining({ yearsAgo: 1, title: 'Lisbon', logName: 'Trips', occurredOn: yearAgo, endedOn: null })]);
    expect(((await call('GET /api/life/on-this-day', { as: bob, status: 200 })).body as { items: Item[] }).items).toEqual([]);
    await call('GET /api/life/on-this-day', { as: alice, query: { today: '2020-01-01' }, status: 400, code: 'VALIDATION_FAILED' });
  });
});
