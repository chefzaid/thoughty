/**
 * A month in Life tracking (ADR 0029 › Links to the rest of Thoughty): each log's items done or under way that month,
 * for the monthly recap email beside the journal's numbers.
 */

/** The most logs a month names, those with the most items first. */
export const LIFE_MONTH_LOGS = 5;
/** The most item titles named for each log, the earliest first. */
export const LIFE_MONTH_TITLES = 3;

/** A log's month: its name and icon, how many items it held, and the first titles. */
export interface LifeMonthLog {
  logId: number;
  logName: string;
  logIcon: string | null;
  count: number;
  titles: string[];
}

/**
 * The writer's (`$1`) logs, in logs and areas still tracked, with their items done or under way that began from `$2` to
 * `$3` (days, both included): how many, and the first `$5` titles by day; the logs with the most items first, at most
 * `$4`.
 */
export const LIFE_MONTH_SQL = `
  SELECT l.id AS "logId", l.name AS "logName", l.icon AS "logIcon", COUNT(*)::int AS count,
         (array_agg(i.title ORDER BY i.occurred_on, i.id))[1:$5] AS titles
    FROM life_log_items i
    JOIN life_logs l ON l.id = i.log_id AND l.archived_at IS NULL
    JOIN life_areas a ON a.id = l.area_id AND a.user_id = $1 AND a.archived_at IS NULL
   WHERE i.occurred_on BETWEEN $2::date AND $3::date AND i.status IN ('done', 'in_progress')
   GROUP BY l.id, l.name, l.icon, a.position, l.position
   ORDER BY COUNT(*) DESC, a.position, l.position, l.id
   LIMIT $4`;
