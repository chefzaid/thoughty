import { describeContract } from './contract-suite';

interface Outlook { id: number; year: number; areaId: number | null; hope: number | null; intention: string | null }

/** Life ERP slice 14b over HTTP: each year's hope and intentions, per area and for the life as a whole; bob never reaches alice's. */
describeContract('life-outlooks', (context) => {
  const call: typeof context.client.call = (operation, options) => context.client.call(operation, options);

  it('writes a year’s outlook for the life as a whole and for an area, changes it, takes it away, and keeps it the writer’s', async () => {
    const { alice, bob } = context;
    const area = (await call('POST /api/life/areas', { as: alice, json: { name: 'Work' }, status: 201 })).body as { id: number };

    const life = (await call('PUT /api/life/outlooks/{year}', { as: alice, params: { year: 2026 }, json: { hope: 7, intention: '  Slow down.  ' }, status: 200 })).body as { outlook: Outlook };
    expect(life.outlook).toMatchObject({ year: 2026, areaId: null, hope: 7, intention: 'Slow down.' });
    await call('PUT /api/life/outlooks/{year}', { as: alice, params: { year: 2026 }, json: { areaId: area.id, hope: 6, intention: '' }, status: 200 });
    await call('PUT /api/life/outlooks/{year}', { as: alice, params: { year: 2026 }, json: { hope: 11 }, status: 400, code: 'VALIDATION_FAILED' });
    await call('PUT /api/life/outlooks/{year}', { as: alice, params: { year: 2026 }, json: { hope: 6.5 }, status: 400, code: 'VALIDATION_FAILED' });
    await call('PUT /api/life/outlooks/{year}', { as: alice, params: { year: 1899 }, json: { hope: 5 }, status: 400, code: 'LIFE_PERIOD_INVALID' });
    await call('PUT /api/life/outlooks/{year}', { as: bob, params: { year: 2026 }, json: { areaId: area.id, hope: 5 }, status: 404, code: 'LIFE_AREA_NOT_FOUND' });

    const listed = (await call('GET /api/life/outlooks', { as: alice, status: 200 })).body as { outlooks: Outlook[]; limit: number };
    expect(listed.outlooks.map((each) => [each.areaId, each.hope, each.intention])).toEqual([[null, 7, 'Slow down.'], [area.id, 6, null]]);
    expect(listed.limit).toBe(2000);
    expect(((await call('GET /api/life/outlooks', { as: bob, status: 200 })).body as { outlooks: Outlook[] }).outlooks).toEqual([]);

    const cleared = (await call('PUT /api/life/outlooks/{year}', { as: alice, params: { year: 2026 }, json: { areaId: area.id, hope: null }, status: 200 })).body as { outlook: Outlook | null };
    expect(cleared.outlook).toBeNull();

    const download = JSON.parse((await call('GET /api/config/download-data', { as: alice, status: 200, contentType: /^application\/json/ })).text) as {
      lifeErpOutlooks: { year: number; areaId: number | null; hope: number | null; intention: string | null }[];
    };
    expect(download.lifeErpOutlooks).toEqual([expect.objectContaining({ year: 2026, areaId: null, hope: 7, intention: 'Slow down.' })]);
  });
});
