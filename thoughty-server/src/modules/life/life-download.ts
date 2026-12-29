/** Anything that runs a query: a data source, a repository or a query runner. */
interface DownloadQueryRunner {
  query(sql: string, parameters?: unknown[]): Promise<unknown>;
}

/**
 * The writer's Life ERP data for their data download (ADR 0029): every area in their order, archived ones included,
 * with its sub-areas and its metrics, each metric with its definition (a choice's options in `labels`) and every value
 * it holds: `value` (a number, or a choice's option key), `text` (a text metric's words) or `notApplicable`, with its
 * `marker` (typed after `|` in its cell; null for none). A period
 * without a value has no data and is not listed. `periodStart` is the period's first day (a week's Monday). Areas and
 * metrics carry the days they are tracked between (`startsOn`, `endsOn`) and the life era those come from (`eraId`); a
 * metric the scale preset it follows (`scaleId`) and the metric it succeeds (`replacesMetricId`). Each area's logs come with
 * their fields (a definition like a metric's) and every item: its title, status, days, and the value of each field it
 * fills (`value`, a number or a choice's key; `text`, words or a link; `date`, a day). Since slice 7, an area carries the
 * diary and tags whose entries it shows (`diaryId`, `tags`), and a metric whether the check-in asks for it (`checkIn`) and
 * its notes: the entries written about its periods (`notes`: `periodStart`, `entryId`, the entry being in `entries`).
 * Since slice 8, a counter carries what it counts (`counterTags`, `counterPersonIds`, `counterGroups`) and only the counts
 * typed by hand in its `values` (the counted ones come from the entries), and a log item the entries written about it
 * (`notes`: `entryId`). Since slice 9, a formula carries its `formula`, the metrics it reads named by their ids in braces
 * (`{12}`), and no `values`: they are worked out from the metrics it reads (ADR 0031). Since slice 10, a metric carries
 * its `rollup` (a daily or weekly one's roll-up into months and years, worked out, not kept), a formula may read metrics
 * of other areas (all in this download), and a log metric carries the log and field it reads (`logId`, `logFieldId`,
 * a log and a field of this download) and only the values typed by hand in its `values` (the fed ones come from the log).
 * Since slice 12, a metric carries its `target`, whether it is a `habit`, and the days of the week its typical week plans
 * it on (`plannedDays`, 1 for Monday to 7 for Sunday). Since slice 13, areas and metrics carry how much they count in
 * the life score and their area's score (`scoreWeight`, 0 to 10), and an area whether it is marked `sensitive`
 * (left off dashboards and the year in review).
 */
export async function collectLifeErpForDownload(runner: DownloadQueryRunner, userId: number) {
  return (await runner.query(
    `SELECT a.id, a.name, a.icon, a.color, a.description, a.position, a.archived_at AS "archivedAt",
            to_char(a.starts_on, 'YYYY-MM-DD') AS "startsOn", to_char(a.ends_on, 'YYYY-MM-DD') AS "endsOn", a.era_id AS "eraId",
            a.diary_id AS "diaryId", a.tags, a.score_weight AS "scoreWeight", a.sensitive, a.created_at AS "createdAt", a.updated_at AS "updatedAt",
            (SELECT COALESCE(json_agg(json_build_object(
                      'frequency', n.frequency, 'periodStart', to_char(n.period_start, 'YYYY-MM-DD'),
                      'entryId', n.entry_id, 'createdAt', n.created_at)
                    ORDER BY n.period_start, n.entry_id), '[]'::json)
               FROM life_entry_links n WHERE n.area_id = a.id) AS "notes",
            (SELECT COALESCE(json_agg(json_build_object('id', s.id, 'name', s.name, 'position', s.position, 'createdAt', s.created_at)
                                      ORDER BY s.position, s.id), '[]'::json)
               FROM life_sub_areas s WHERE s.area_id = a.id) AS "subAreas",
            (SELECT COALESCE(json_agg(json_build_object(
                      'id', m.id, 'subAreaId', m.sub_area_id, 'name', m.name, 'helpText', m.help_text, 'type', m.type,
                      'frequency', m.frequency, 'direction', m.direction, 'minValue', m.min_value, 'maxValue', m.max_value,
                      'unit', m.unit, 'labels', m.labels, 'scaleId', m.scale_id, 'position', m.position, 'archivedAt', m.archived_at,
                      'startsOn', to_char(m.starts_on, 'YYYY-MM-DD'), 'endsOn', to_char(m.ends_on, 'YYYY-MM-DD'), 'eraId', m.era_id,
                      'replacesMetricId', m.replaces_metric_id, 'checkIn', m.check_in,
                      'counterTags', m.counter_tags, 'counterPersonIds', m.counter_person_ids, 'counterGroups', m.counter_groups,
                      'formula', m.formula, 'rollup', m.rollup, 'logId', m.log_id, 'logFieldId', m.log_field_id,
                      'logFilterFieldId', m.log_filter_field_id, 'logFilterValue', m.log_filter_value,
                      'target', m.target, 'habit', m.habit, 'plannedDays', m.planned_days, 'scoreWeight', m.score_weight,
                      'createdAt', m.created_at, 'updatedAt', m.updated_at,
                      'notes', (SELECT COALESCE(json_agg(json_build_object(
                                         'periodStart', to_char(n.period_start, 'YYYY-MM-DD'), 'entryId', n.entry_id, 'createdAt', n.created_at)
                                       ORDER BY n.period_start, n.entry_id), '[]'::json)
                                  FROM life_entry_links n WHERE n.metric_id = m.id),
                      'values', (SELECT COALESCE(json_agg(json_build_object(
                                          'periodStart', to_char(v.period_start, 'YYYY-MM-DD'),
                                          'value', COALESCE(v.number_value, v.choice_value), 'text', v.text_value,
                                          'notApplicable', v.not_applicable, 'marker', v.marker, 'coverage', v.coverage, 'updatedAt', v.updated_at)
                                        ORDER BY v.period_start), '[]'::json)
                                   FROM life_metric_values v WHERE v.metric_id = m.id))
                    ORDER BY m.position, m.id), '[]'::json)
               FROM life_metrics m WHERE m.area_id = a.id) AS "metrics",
            (SELECT COALESCE(json_agg(json_build_object(
                      'id', l.id, 'name', l.name, 'icon', l.icon, 'position', l.position, 'archivedAt', l.archived_at,
                      'createdAt', l.created_at, 'updatedAt', l.updated_at,
                      'fields', (SELECT COALESCE(json_agg(json_build_object(
                                          'id', f.id, 'name', f.name, 'type', f.type, 'minValue', f.min_value, 'maxValue', f.max_value,
                                          'unit', f.unit, 'labels', f.labels, 'position', f.position)
                                        ORDER BY f.position, f.id), '[]'::json)
                                   FROM life_log_fields f WHERE f.log_id = l.id),
                      'items', (SELECT COALESCE(json_agg(json_build_object(
                                         'id', i.id, 'title', i.title, 'status', i.status,
                                         'occurredOn', to_char(i.occurred_on, 'YYYY-MM-DD'), 'endedOn', to_char(i.ended_on, 'YYYY-MM-DD'),
                                         'repeatEvery', i.repeat_every, 'repeatUntil', to_char(i.repeat_until, 'YYYY-MM-DD'), 'tags', i.tags,
                                         'createdAt', i.created_at, 'updatedAt', i.updated_at,
                                         'notes', (SELECT COALESCE(json_agg(json_build_object('entryId', n.entry_id, 'createdAt', n.created_at)
                                                                   ORDER BY n.entry_id), '[]'::json)
                                                     FROM life_entry_links n WHERE n.log_item_id = i.id),
                                         'values', (SELECT COALESCE(json_agg(json_build_object(
                                                             'fieldId', iv.field_id, 'value', COALESCE(iv.number_value, iv.choice_value),
                                                             'text', iv.text_value, 'date', to_char(iv.date_value, 'YYYY-MM-DD'))
                                                           ORDER BY iv.field_id), '[]'::json)
                                                      FROM life_log_item_values iv WHERE iv.item_id = i.id))
                                       ORDER BY i.occurred_on NULLS LAST, i.id), '[]'::json)
                                  FROM life_log_items i WHERE i.log_id = l.id))
                    ORDER BY l.position, l.id), '[]'::json)
               FROM life_logs l WHERE l.area_id = a.id) AS "logs"
       FROM life_areas a
      WHERE a.user_id = $1
      ORDER BY a.position, a.id`,
    [userId],
  )) as Array<Record<string, unknown>>;
}

/** The writer's scale presets for their data download, by name: each with its range and words. */
export async function collectLifeScalesForDownload(runner: DownloadQueryRunner, userId: number) {
  return (await runner.query(
    `SELECT id, name, min_value AS "minValue", max_value AS "maxValue", labels, created_at AS "createdAt", updated_at AS "updatedAt"
       FROM life_scales WHERE user_id = $1 ORDER BY LOWER(name), id`,
    [userId],
  )) as Array<Record<string, unknown>>;
}

/** The writer's check-in reminder for their data download, or null before it was first saved. */
export async function collectLifeCheckInReminderForDownload(runner: DownloadQueryRunner, userId: number) {
  const rows = (await runner.query(
    `SELECT enabled, push, delivery_hour AS "deliveryHour", time_zone AS "timeZone", next_send_at AS "nextSendAt",
            to_char(last_sent_on, 'YYYY-MM-DD') AS "lastSentOn", created_at AS "createdAt", updated_at AS "updatedAt"
       FROM life_check_in_reminders WHERE user_id = $1`,
    [userId],
  )) as Array<Record<string, unknown>>;
  return rows[0] ?? null;
}

/** The reflections written at the end of the writer's check-ins for their data download: each entry with its check-in's day. */
export async function collectLifeCheckInReflectionsForDownload(runner: DownloadQueryRunner, userId: number) {
  return (await runner.query(
    `SELECT to_char(day, 'YYYY-MM-DD') AS day, entry_id AS "entryId", created_at AS "createdAt"
       FROM life_check_in_reflections WHERE user_id = $1 ORDER BY day, id`,
    [userId],
  )) as Array<Record<string, unknown>>;
}

/** The writer's goals for their data download, in the order they were set: each with the metric or log (and field) it measures. */
export async function collectLifeGoalsForDownload(runner: DownloadQueryRunner, userId: number) {
  return (await runner.query(
    `SELECT id, name, metric_id AS "metricId", log_id AS "logId", log_field_id AS "logFieldId", measure, comparison, target, span,
            to_char(starts_on, 'YYYY-MM-DD') AS "startsOn", to_char(ends_on, 'YYYY-MM-DD') AS "endsOn",
            created_at AS "createdAt", updated_at AS "updatedAt"
       FROM life_goals WHERE user_id = $1 ORDER BY id`,
    [userId],
  )) as Array<Record<string, unknown>>;
}

/** The writer's dashboards for their data download, in their order: each with its widgets in theirs, and what each shows. */
export async function collectLifeDashboardsForDownload(runner: DownloadQueryRunner, userId: number) {
  return (await runner.query(
    `SELECT d.id, d.name, d.position, d.created_at AS "createdAt", d.updated_at AS "updatedAt",
            (SELECT COALESCE(json_agg(json_build_object(
                      'id', w.id, 'kind', w.kind, 'metricId', w.metric_id, 'logId', w.log_id, 'chart', w.chart, 'span', w.span,
                      'position', w.position, 'createdAt', w.created_at, 'updatedAt', w.updated_at)
                    ORDER BY w.position, w.id), '[]'::json)
               FROM life_dashboard_widgets w WHERE w.dashboard_id = d.id) AS widgets
       FROM life_dashboards d WHERE d.user_id = $1 ORDER BY d.position, d.id`,
    [userId],
  )) as Array<Record<string, unknown>>;
}

/** The writer's life events for their data download, by the entry's day: each entry marked with its area and impact. */
export async function collectLifeEventsForDownload(runner: DownloadQueryRunner, userId: number) {
  return (await runner.query(
    `SELECT v.entry_id AS "entryId", v.area_id AS "areaId", v.impact, v.created_at AS "createdAt", v.updated_at AS "updatedAt"
       FROM life_events v JOIN entries e ON e.id = v.entry_id
      WHERE v.user_id = $1 ORDER BY e.date, e.id`,
    [userId],
  )) as Array<Record<string, unknown>>;
}

/** The writer's year outlooks for their data download, by year, the life as a whole before the areas. */
export async function collectLifeOutlooksForDownload(runner: DownloadQueryRunner, userId: number) {
  return (await runner.query(
    `SELECT o.year, o.area_id AS "areaId", o.hope, o.intention, o.created_at AS "createdAt", o.updated_at AS "updatedAt"
       FROM life_year_outlooks o WHERE o.user_id = $1 ORDER BY o.year, o.area_id NULLS FIRST`,
    [userId],
  )) as Array<Record<string, unknown>>;
}

/**
 * Everything of Life tracking's for the writer's data download (ADR 0029), under the keys the download gives them:
 * - `lifeErp`: areas, sub-areas, metrics and their values, and logs with their items;
 * - `lifeErpScales`: the scale presets ratings share;
 * - `lifeCheckInReminder` (slice 7): its hour, zone, email and devices switches;
 * - `lifeCheckInReflections` (slice 8): each entry kept with the day of its check-in;
 * - `lifeErpGoals` (slice 12): the goals on metrics and logs;
 * - `lifeErpDashboards` (slice 13): the dashboards and their widgets;
 * - `lifeErpEvents` (slice 14): the entries marked as life events, with their area and impact (the entries are in
 *   `entries`; the eras' areas and states are in `lifeEras`);
 * - `lifeErpOutlooks` (slice 14b): each year's hope and intentions, per area and for the life as a whole.
 */
export async function collectLifeForDownload(runner: DownloadQueryRunner, userId: number) {
  const [lifeErp, lifeErpScales, lifeCheckInReminder, lifeCheckInReflections, lifeErpGoals, lifeErpDashboards, lifeErpEvents, lifeErpOutlooks] = await Promise.all([
    collectLifeErpForDownload(runner, userId),
    collectLifeScalesForDownload(runner, userId),
    collectLifeCheckInReminderForDownload(runner, userId),
    collectLifeCheckInReflectionsForDownload(runner, userId),
    collectLifeGoalsForDownload(runner, userId),
    collectLifeDashboardsForDownload(runner, userId),
    collectLifeEventsForDownload(runner, userId),
    collectLifeOutlooksForDownload(runner, userId),
  ]);
  return { lifeErp, lifeErpScales, lifeCheckInReminder, lifeCheckInReflections, lifeErpGoals, lifeErpDashboards, lifeErpEvents, lifeErpOutlooks };
}
