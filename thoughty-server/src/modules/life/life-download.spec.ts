import { collectLifeErpForDownload, collectLifeScalesForDownload } from './life-download';

describe('collectLifeErpForDownload', () => {
  it('reads every area of the writer with its sub-areas, metrics and their values', async () => {
    const rows = [{ id: 3, name: 'Health', subAreas: [], metrics: [{ id: 12, name: 'Sleep', values: [] }] }];
    const runner = { query: jest.fn().mockResolvedValue(rows) };

    await expect(collectLifeErpForDownload(runner, 7)).resolves.toBe(rows);
    const [sql, parameters] = runner.query.mock.calls[0] as [string, unknown[]];
    expect(sql).toContain('WHERE a.user_id = $1');
    expect(sql).toContain('FROM life_sub_areas s WHERE s.area_id = a.id');
    expect(sql).toContain('FROM life_metric_values v WHERE v.metric_id = m.id');
    expect(sql).toContain("'notApplicable', v.not_applicable");
    expect(sql).toContain("'value', COALESCE(v.number_value, v.choice_value), 'text', v.text_value");
    expect(sql).toContain("'scaleId', m.scale_id");
    expect(sql).toContain("'replacesMetricId', m.replaces_metric_id");
    expect(sql).toContain('to_char(a.starts_on, \'YYYY-MM-DD\') AS "startsOn"');
    expect(parameters).toEqual([7]);
  });

  it('reads the writer’s scale presets by name', async () => {
    const runner = { query: jest.fn().mockResolvedValue([]) };

    await expect(collectLifeScalesForDownload(runner, 7)).resolves.toEqual([]);
    const [sql, parameters] = runner.query.mock.calls[0] as [string, unknown[]];
    expect(sql).toContain('FROM life_scales WHERE user_id = $1');
    expect(parameters).toEqual([7]);
  });
});
