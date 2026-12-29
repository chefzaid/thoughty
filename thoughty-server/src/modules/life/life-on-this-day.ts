/**
 * On this day in Life tracking (ADR 0029 › Links to the rest of Thoughty): the log items that were happening on the
 * writer's month and day in an earlier year, "a year ago today you were in Lisbon", for Highlights beside the journal's
 * entries of that day.
 */

/** The most items one day shows, the most recent years first. */
export const LIFE_ON_THIS_DAY_ITEMS = 10;

/** One item on the day, as the database answers it. */
export interface LifeOnThisDayRow {
  itemId: number;
  title: string;
  logId: number;
  logName: string;
  logIcon: string | null;
  areaId: number;
  occurredOn: string;
  endedOn: string | null;
  day: string;
  yearsAgo: number | string;
}

export interface LifeOnThisDayItem extends Omit<LifeOnThisDayRow, 'yearsAgo'> {
  yearsAgo: number;
}

/**
 * The writer's (`$1`) log items done or under way, in logs and areas still tracked, whose days (from the day it happened
 * to its last day, or that day alone), moved on by a whole number of years, hold `$2`: `yearsAgo` is the fewest such
 * years (trying the item's last year, then its first, so a trip across New Year counts) and `day` the item's own day
 * then. Moving a day on is date arithmetic, so a 29 February comes back on the 28th in a year without one. The most
 * recent first, at most `$4`; `$3` is `$2`'s year.
 */
export const LIFE_ON_THIS_DAY_SQL = `
  WITH placed AS (
    SELECT i.id, i.title, i.occurred_on, i.ended_on, COALESCE(i.ended_on, i.occurred_on) AS last_on,
           l.id AS log_id, l.name AS log_name, l.icon AS log_icon, l.area_id
      FROM life_log_items i
      JOIN life_logs l ON l.id = i.log_id AND l.archived_at IS NULL
      JOIN life_areas a ON a.id = l.area_id AND a.user_id = $1 AND a.archived_at IS NULL
     WHERE i.occurred_on IS NOT NULL AND i.occurred_on < $2::date AND i.status IN ('done', 'in_progress')
  )
  SELECT p.id AS "itemId", p.title, p.log_id AS "logId", p.log_name AS "logName", p.log_icon AS "logIcon", p.area_id AS "areaId",
         to_char(p.occurred_on, 'YYYY-MM-DD') AS "occurredOn", to_char(p.ended_on, 'YYYY-MM-DD') AS "endedOn",
         to_char(GREATEST(p.occurred_on, LEAST(p.last_on, ($2::date - make_interval(years => chosen.k))::date)), 'YYYY-MM-DD') AS day,
         chosen.k AS "yearsAgo"
    FROM placed p
    CROSS JOIN LATERAL (
      SELECT c.k
        FROM (VALUES ($3::int - EXTRACT(YEAR FROM p.last_on)::int), ($3::int - EXTRACT(YEAR FROM p.occurred_on)::int)) AS c(k)
       WHERE c.k >= 1
         AND $2::date BETWEEN (p.occurred_on + make_interval(years => c.k))::date AND (p.last_on + make_interval(years => c.k))::date
       ORDER BY c.k
       LIMIT 1
    ) chosen
   ORDER BY chosen.k, p.occurred_on DESC, p.id
   LIMIT $4`;

/** The rows as the API answers them, the years as numbers. */
export const toLifeOnThisDay = (rows: readonly LifeOnThisDayRow[]): LifeOnThisDayItem[] =>
  rows.map((row) => ({ ...row, yearsAgo: Number(row.yearsAgo) }));

/** The most values one day shows, the most recent years first. */
export const LIFE_ON_THIS_DAY_VALUES = 12;
/** How many years back a day's values are looked for. */
export const LIFE_ON_THIS_DAY_YEARS = 50;
/** The daily metrics whose values come back: those read as one number. */
export const LIFE_ON_THIS_DAY_TYPES = ['rating', 'number', 'duration', 'boolean', 'choice'] as const;

/** One value on the day, as the database answers it. */
export interface LifeOnThisDayValueRow {
  yearsAgo: number | string;
  day: string;
  metricId: number;
  metricName: string;
  areaId: number;
  areaName: string;
  areaIcon: string | null;
  type: (typeof LIFE_ON_THIS_DAY_TYPES)[number];
  unit: string | null;
  minValue: string | null;
  maxValue: string | null;
  labels: { value: number; label: string }[];
  value: string | number;
}

export interface LifeOnThisDayValue extends Omit<LifeOnThisDayValueRow, 'yearsAgo' | 'minValue' | 'maxValue' | 'value'> {
  yearsAgo: number;
  minValue: number | null;
  maxValue: number | null;
  value: number;
}

/**
 * The values the writer (`$1`) recorded for their daily metrics read as one number (a rating, a number, a duration, yes
 * or no, a choice), in metrics and areas still tracked, on `$2` moved back by 1 to `$3` whole years: "a year ago today
 * your mood was 4". Not applicable and empty days are left out. The most recent years first, then in the writer's
 * order of areas and metrics, at most `$4`.
 */
export const LIFE_ON_THIS_DAY_VALUES_SQL = `
  SELECT years.k AS "yearsAgo", to_char(v.period_start, 'YYYY-MM-DD') AS day,
         m.id AS "metricId", m.name AS "metricName", a.id AS "areaId", a.name AS "areaName", a.icon AS "areaIcon",
         m.type, m.unit, m.min_value AS "minValue", m.max_value AS "maxValue", m.labels,
         COALESCE(v.number_value, v.choice_value) AS value
    FROM generate_series(1, $3::int) AS years(k)
    JOIN life_metric_values v ON v.period_start = ($2::date - make_interval(years => years.k))::date
    JOIN life_metrics m ON m.id = v.metric_id AND m.frequency = 'day' AND m.archived_at IS NULL
                       AND m.type IN (${LIFE_ON_THIS_DAY_TYPES.map((type) => `'${type}'`).join(', ')})
    JOIN life_areas a ON a.id = m.area_id AND a.user_id = $1 AND a.archived_at IS NULL
   WHERE v.not_applicable = FALSE AND COALESCE(v.number_value, v.choice_value) IS NOT NULL
   ORDER BY years.k, a.position, a.id, m.position, m.id
   LIMIT $4`;

const numberOrNull = (value: string | null) => (value === null ? null : Number(value));

/** The rows as the API answers them: the years, range and value as numbers. */
export const toLifeOnThisDayValues = (rows: readonly LifeOnThisDayValueRow[]): LifeOnThisDayValue[] =>
  rows.map((row) => ({ ...row, yearsAgo: Number(row.yearsAgo), minValue: numberOrNull(row.minValue), maxValue: numberOrNull(row.maxValue), value: Number(row.value) }));

/** The most upcoming planned items (appointments, check-ups, plans) shown as reminders. */
export const LIFE_UPCOMING_ITEMS = 10;
/** How many days ahead upcoming planned items are reminded of, inclusive of today. */
export const LIFE_UPCOMING_DAYS = 30;

export interface LifeUpcomingItemRow {
  itemId: number;
  title: string;
  logId: number;
  logName: string;
  logIcon: string | null;
  areaId: number;
  areaName: string;
  occurredOn: string;
  endedOn: string | null;
  daysUntil: number | string;
}

export interface LifeUpcomingItem extends Omit<LifeUpcomingItemRow, 'daysUntil'> {
  daysUntil: number;
}

/**
 * Planned log items (such as appointments and check-ups) scheduled between `$2` (today) and `$2 + $3` days ahead,
 * in logs and areas still tracked, soonest first, at most `$4`.
 */
export const LIFE_UPCOMING_ITEMS_SQL = `
  SELECT i.id AS "itemId", i.title, l.id AS "logId", l.name AS "logName", l.icon AS "logIcon",
         a.id AS "areaId", a.name AS "areaName",
         to_char(i.occurred_on, 'YYYY-MM-DD') AS "occurredOn",
         to_char(i.ended_on, 'YYYY-MM-DD') AS "endedOn",
         (i.occurred_on - $2::date)::int AS "daysUntil"
    FROM life_log_items i
    JOIN life_logs l ON l.id = i.log_id AND l.archived_at IS NULL
    JOIN life_areas a ON a.id = l.area_id AND a.user_id = $1 AND a.archived_at IS NULL
   WHERE i.status = 'planned'
     AND i.occurred_on IS NOT NULL
     AND i.occurred_on BETWEEN $2::date AND ($2::date + $3::int)
   ORDER BY i.occurred_on ASC, i.id ASC
   LIMIT $4`;

/** The rows as the API answers them, with `daysUntil` normalized as a number. */
export const toLifeUpcoming = (rows: readonly LifeUpcomingItemRow[]): LifeUpcomingItem[] =>
  rows.map((row) => ({ ...row, daysUntil: Number(row.daysUntil) }));
