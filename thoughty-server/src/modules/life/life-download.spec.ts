import { collectLifeCheckInReflectionsForDownload, collectLifeDashboardsForDownload, collectLifeErpForDownload, collectLifeEventsForDownload, collectLifeForDownload, collectLifeGoalsForDownload, collectLifeOutlooksForDownload, collectLifeScalesForDownload } from './life-download';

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

  it('reads each area’s logs with their fields, items and each item’s values', async () => {
    const runner = { query: jest.fn().mockResolvedValue([]) };

    await collectLifeErpForDownload(runner, 7);
    const [sql] = runner.query.mock.calls[0] as [string, unknown[]];
    expect(sql).toContain('FROM life_logs l WHERE l.area_id = a.id) AS "logs"');
    expect(sql).toContain('FROM life_log_fields f WHERE f.log_id = l.id');
    expect(sql).toContain('FROM life_log_items i WHERE i.log_id = l.id');
    expect(sql).toContain("'value', COALESCE(iv.number_value, iv.choice_value)");
    expect(sql).toContain("'date', to_char(iv.date_value, 'YYYY-MM-DD')");
    expect(sql).toContain("'status', i.status");
    expect(sql).toContain('FROM life_entry_links n WHERE n.log_item_id = i.id');
  });

  it('reads what each counter counts, and the reflections of the check-ins', async () => {
    const runner = { query: jest.fn().mockResolvedValue([]) };

    await collectLifeErpForDownload(runner, 7);
    expect(runner.query.mock.calls[0][0]).toContain("'counterTags', m.counter_tags, 'counterPersonIds', m.counter_person_ids, 'counterGroups', m.counter_groups");
    expect(runner.query.mock.calls[0][0]).toContain("'formula', m.formula");
    expect(runner.query.mock.calls[0][0]).toContain("'rollup', m.rollup, 'logId', m.log_id, 'logFieldId', m.log_field_id");
    expect(runner.query.mock.calls[0][0]).toContain("'logFilterFieldId', m.log_filter_field_id, 'logFilterValue', m.log_filter_value");
    expect(runner.query.mock.calls[0][0]).toContain("'target', m.target, 'habit', m.habit, 'plannedDays', m.planned_days, 'scoreWeight', m.score_weight");
    expect(runner.query.mock.calls[0][0]).toContain('a.score_weight AS "scoreWeight", a.sensitive');

    await expect(collectLifeCheckInReflectionsForDownload(runner, 7)).resolves.toEqual([]);
    const [sql, parameters] = runner.query.mock.calls[1] as [string, unknown[]];
    expect(sql).toContain('FROM life_check_in_reflections WHERE user_id = $1');
    expect(parameters).toEqual([7]);
  });

  it('reads the writer’s scale presets by name', async () => {
    const runner = { query: jest.fn().mockResolvedValue([]) };

    await expect(collectLifeScalesForDownload(runner, 7)).resolves.toEqual([]);
    const [sql, parameters] = runner.query.mock.calls[0] as [string, unknown[]];
    expect(sql).toContain('FROM life_scales WHERE user_id = $1');
    expect(parameters).toEqual([7]);
  });

  it('reads the writer’s goals in the order they were set, and everything of Life tracking under its keys', async () => {
    const goals = [{ id: 4, metricId: 12, measure: 'average' }];
    const runner = { query: jest.fn(async (sql: string) => (sql.includes('FROM life_goals') ? goals : [])) };

    await expect(collectLifeGoalsForDownload(runner, 7)).resolves.toBe(goals);
    expect(runner.query).toHaveBeenCalledWith(expect.stringContaining('FROM life_goals WHERE user_id = $1 ORDER BY id'), [7]);
    await expect(collectLifeForDownload(runner, 7)).resolves.toEqual({
      lifeErp: [], lifeErpScales: [], lifeCheckInReminder: null, lifeCheckInReflections: [], lifeErpGoals: goals, lifeErpDashboards: [], lifeErpEvents: [], lifeErpOutlooks: [],
    });
  });

  it('reads the writer’s dashboards in their order, each with its widgets in theirs', async () => {
    const dashboards = [{ id: 2, name: 'Overview', widgets: [{ id: 5, kind: 'scores', chart: 'line', span: 'month' }] }];
    const runner = { query: jest.fn().mockResolvedValue(dashboards) };

    await expect(collectLifeDashboardsForDownload(runner, 7)).resolves.toBe(dashboards);
    const [sql, parameters] = runner.query.mock.calls[0] as [string, unknown[]];
    expect(sql).toContain('FROM life_dashboards d WHERE d.user_id = $1 ORDER BY d.position, d.id');
    expect(sql).toContain('FROM life_dashboard_widgets w WHERE w.dashboard_id = d.id');
    expect(sql).toContain("'metricId', w.metric_id, 'logId', w.log_id, 'chart', w.chart, 'span', w.span");
    expect(parameters).toEqual([7]);
  });

  it('reads the writer’s life events by the entry’s day, each with its area and impact', async () => {
    const events = [{ entryId: 40, areaId: 3, impact: 2 }];
    const runner = { query: jest.fn().mockResolvedValue(events) };

    await expect(collectLifeEventsForDownload(runner, 7)).resolves.toBe(events);
    const [sql, parameters] = runner.query.mock.calls[0] as [string, unknown[]];
    expect(sql).toContain('FROM life_events v JOIN entries e ON e.id = v.entry_id');
    expect(sql).toContain('WHERE v.user_id = $1 ORDER BY e.date, e.id');
    expect(parameters).toEqual([7]);
  });

  it('reads the writer’s year outlooks by year, the life as a whole before the areas', async () => {
    const outlooks = [{ year: 2026, areaId: null, hope: 7, intention: 'Slow down' }];
    const runner = { query: jest.fn().mockResolvedValue(outlooks) };

    await expect(collectLifeOutlooksForDownload(runner, 7)).resolves.toBe(outlooks);
    const [sql, parameters] = runner.query.mock.calls[0] as [string, unknown[]];
    expect(sql).toContain('FROM life_year_outlooks o WHERE o.user_id = $1 ORDER BY o.year, o.area_id NULLS FIRST');
    expect(parameters).toEqual([7]);
  });
});
