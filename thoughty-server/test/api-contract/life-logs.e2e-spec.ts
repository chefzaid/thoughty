import { describeContract } from './contract-suite';

interface Field { id: number; name: string; type: string }
interface Log { id: number; name: string; itemCount: number; archived: boolean; fields: Field[] }
interface Item { id: number; title: string; status: string; occurredOn: string | null; values: { fieldId: number; value: number | null; text: string | null; date: string | null }[] }

/** Life ERP's logs over HTTP (ADR 0029, slice 6): alice's own, with typed fields and items; bob never reaches them. */
describeContract('life-logs', (context) => {
  const call: typeof context.client.call = (operation, options) => context.client.call(operation, options);

  it('keeps a log with typed fields and items, checks every value, and carries it all in the data download', async () => {
    const { alice, bob } = context;
    const area = (await call('POST /api/life/areas', { as: alice, json: { name: 'Travels' }, status: 201 })).body as { id: number };
    const trips = (await call('POST /api/life/areas/{id}/logs', {
      as: alice,
      params: { id: area.id },
      json: {
        name: 'Trips',
        icon: '✈️',
        fields: [
          { name: 'Country', type: 'text' },
          { name: 'With', type: 'choice', labels: [{ value: 1, label: 'Solo' }, { value: 2, label: 'Friends' }] },
          { name: 'Cost', type: 'money', unit: '€', minValue: 0 },
        ],
      },
      status: 201,
    })).body as Log;
    const [country, company, cost] = trips.fields;
    await call('POST /api/life/areas/{id}/logs', { as: alice, params: { id: area.id }, json: { name: 'trips' }, status: 409, code: 'LIFE_LOG_NAME_TAKEN' });
    await call('POST /api/life/areas/{id}/logs', { as: bob, params: { id: area.id }, json: { name: 'Mine' }, status: 404, code: 'LIFE_AREA_NOT_FOUND' });
    const rating = (await call('POST /api/life/logs/{id}/fields', { as: alice, params: { id: trips.id }, json: { name: 'Rating', type: 'rating' }, status: 201 })).body as Field;
    await call('POST /api/life/logs/{id}/fields', { as: alice, params: { id: trips.id }, json: { name: 'Site', type: 'link', unit: 'px' }, status: 400, code: 'LIFE_METRIC_SCALE_INVALID' });

    const lisbon = (await call('POST /api/life/logs/{id}/items', {
      as: alice,
      params: { id: trips.id },
      json: { title: 'Lisbon', occurredOn: '2024-05-10', endedOn: '2024-05-14', values: [{ fieldId: country.id, text: 'Portugal' }, { fieldId: company.id, value: 2 }, { fieldId: cost.id, value: 640.5 }] },
      status: 201,
    })).body as Item;
    expect(lisbon).toMatchObject({ title: 'Lisbon', status: 'done', values: [{ fieldId: country.id, text: 'Portugal' }, { fieldId: company.id, value: 2 }, { fieldId: cost.id, value: 640.5 }] });
    await call('POST /api/life/logs/{id}/items', { as: alice, params: { id: trips.id }, json: { title: 'Bad', values: [{ fieldId: company.id, value: 3 }] }, status: 400, code: 'LIFE_LOG_VALUE_INVALID' });
    await call('POST /api/life/logs/{id}/items', { as: alice, params: { id: trips.id }, json: { title: 'Bad', endedOn: '2024-01-01' }, status: 400, code: 'LIFE_DATES_INVALID' });
    const japan = (await call('POST /api/life/logs/{id}/items', { as: alice, params: { id: trips.id }, json: { title: 'Japan', status: 'wishlist' }, status: 201 })).body as Item;
    await call('PATCH /api/life/log-items/{id}', { as: bob, params: { id: japan.id }, json: { title: 'Mine' }, status: 404, code: 'LIFE_LOG_ITEM_NOT_FOUND' });
    const ticked = (await call('PATCH /api/life/log-items/{id}', {
      as: alice, params: { id: japan.id }, json: { status: 'done', occurredOn: '2026-04-02', values: [{ fieldId: rating.id, value: 5 }] }, status: 200,
    })).body as Item;
    expect(ticked).toMatchObject({ status: 'done', occurredOn: '2026-04-02', values: [{ fieldId: rating.id, value: 5 }] });

    await call('PATCH /api/life/log-fields/{id}', { as: alice, params: { id: company.id }, json: { type: 'text' }, status: 409, code: 'LIFE_LOG_FIELD_HAS_VALUES' });
    await call('PATCH /api/life/log-fields/{id}', { as: alice, params: { id: company.id }, json: { name: 'Company' }, status: 200 });
    const items = (await call('GET /api/life/logs/{id}/items', { as: alice, params: { id: trips.id }, status: 200 })).body as { items: Item[] };
    expect(items.items.map((item) => item.title)).toEqual(['Japan', 'Lisbon']);
    const listed = (await call('GET /api/life/areas/{id}/logs', { as: alice, params: { id: area.id }, status: 200 })).body as { logs: Log[]; limits: object };
    expect(listed.logs).toEqual([expect.objectContaining({ name: 'Trips', itemCount: 2 })]);
    expect(listed.limits).toEqual({ logs: 20, fields: 30, items: 5000 });

    const download = JSON.parse((await call('GET /api/config/download-data', { as: alice, status: 200, contentType: /^application\/json/ })).text) as { lifeErp: { logs: { name: string; items: { title: string }[] }[] }[] };
    expect(download.lifeErp[0].logs[0]).toMatchObject({ name: 'Trips', items: [{ title: 'Lisbon' }, { title: 'Japan' }] });

    await call('PATCH /api/life/logs/{id}', { as: alice, params: { id: trips.id }, json: { archived: true }, status: 200 });
    await call('DELETE /api/life/log-items/{id}', { as: alice, params: { id: lisbon.id }, status: 409, code: 'LIFE_LOG_ARCHIVED' });
    await call('PATCH /api/life/logs/{id}', { as: alice, params: { id: trips.id }, json: { archived: false }, status: 200 });
    await call('DELETE /api/life/log-items/{id}', { as: alice, params: { id: lisbon.id }, status: 200 });
    await call('DELETE /api/life/log-fields/{id}', { as: alice, params: { id: cost.id }, status: 200 });
    await call('DELETE /api/life/logs/{id}', { as: bob, params: { id: trips.id }, status: 404, code: 'LIFE_LOG_NOT_FOUND' });
    await call('DELETE /api/life/logs/{id}', { as: alice, params: { id: trips.id }, status: 200 });
    expect(((await call('GET /api/life/areas/{id}/logs', { as: alice, params: { id: area.id }, status: 200 })).body as { logs: Log[] }).logs).toEqual([]);
  });

  it('adds the copies of a repeating item already due, and refuses a repeat without a day', async () => {
    const { alice } = context;
    const area = (await call('POST /api/life/areas', { as: alice, json: { name: 'Bills' }, status: 201 })).body as { id: number };
    const subscriptions = (await call('POST /api/life/areas/{id}/logs', { as: alice, params: { id: area.id }, json: { name: 'Subscriptions' }, status: 201 })).body as Log;
    await call('POST /api/life/logs/{id}/items', { as: alice, params: { id: subscriptions.id }, json: { title: 'Someday', repeatEvery: 'month' }, status: 400, code: 'LIFE_DATES_INVALID' });
    await call('POST /api/life/logs/{id}/items', { as: alice, params: { id: subscriptions.id }, json: { title: 'Daily', occurredOn: '2020-01-01', repeatEvery: 'day' }, status: 400, code: 'VALIDATION_FAILED' });
    const music = (await call('POST /api/life/logs/{id}/items', {
      as: alice, params: { id: subscriptions.id }, json: { title: 'Music', occurredOn: '2020-01-31', repeatEvery: 'month', repeatUntil: '2020-04-30' }, status: 201,
    })).body as Item;
    expect(music).toMatchObject({ repeatEvery: 'month', repeatUntil: '2020-04-30' });
    const listed = ((await call('GET /api/life/logs/{id}/items', { as: alice, params: { id: subscriptions.id }, status: 200 })).body as { items: Item[] }).items;
    expect(listed.map((item) => item.occurredOn)).toEqual(['2020-04-30', '2020-03-31', '2020-02-29', '2020-01-31']);
  });

  it('gives items the journal’s tags, counted, renamed and deleted with the entries’ in the tag manager', async () => {
    const { alice } = context;
    const area = (await call('POST /api/life/areas', { as: alice, json: { name: 'Leisure' }, status: 201 })).body as { id: number };
    const films = (await call('POST /api/life/areas/{id}/logs', { as: alice, params: { id: area.id }, json: { name: 'Films' }, status: 201 })).body as Log;
    const dune = (await call('POST /api/life/logs/{id}/items', {
      as: alice, params: { id: films.id }, json: { title: 'Dune', occurredOn: '2024-03-01', tags: [' cinema ', 'cinema', 'scifi'] }, status: 201,
    })).body as Item & { tags: string[] };
    expect(dune.tags).toEqual(['cinema', 'scifi']);
    const usage = async () => ((await call('GET /api/entries/tags', { as: alice, status: 200 })).body as { tags: { tag: string; count: number; lifeItemCount: number }[] }).tags;
    expect(await usage()).toEqual(expect.arrayContaining([{ tag: 'scifi', count: 0, sharedCount: 0, lifeItemCount: 1 }]));

    await call('PATCH /api/entries/tags/rename', { as: alice, json: { oldTag: 'scifi', newTag: 'science fiction' }, status: 200 });
    await call('DELETE /api/entries/tags', { as: alice, query: { tag: 'cinema' }, status: 200 });
    const items = ((await call('GET /api/life/logs/{id}/items', { as: alice, params: { id: films.id }, status: 200 })).body as { items: (Item & { tags: string[] })[] }).items;
    expect(items[0]!.tags).toEqual(['science fiction']);
    await call('PATCH /api/life/log-items/{id}', { as: alice, params: { id: dune.id }, json: { tags: [] }, status: 200 });
  });
});
