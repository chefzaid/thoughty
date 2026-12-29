/**
 * A month in Life tracking (ADR 0029 › Links to the rest of Thoughty): each log's items done or under way that month
 * and each non-sensitive area's 0–10 score (plus the weighted life score), for the monthly recap email beside the
 * journal's numbers.
 */

/** The most logs a month names, those with the most items first. */
export const LIFE_MONTH_LOGS = 5;
/** The most item titles named for each log, the earliest first. */
export const LIFE_MONTH_TITLES = 3;
/** Scores run from 0 to this, matching `lifeAreaScores.ts` on the web. */
export const LIFE_MONTH_SCORE_MAX = 10;

/** A log's month: its name and icon, how many items it held, and the first titles. */
export interface LifeMonthLog {
  logId: number;
  logName: string;
  logIcon: string | null;
  count: number;
  titles: string[];
}

/** One area's 0–10 score for a month. */
export interface LifeMonthAreaScore {
  areaId: number;
  areaName: string;
  areaIcon: string | null;
  score: number;
}

/** The month's weighted life score and each non-sensitive area's score, highest first. */
export interface LifeMonthScores {
  life: number | null;
  areas: LifeMonthAreaScore[];
}

/** One numeric value row read from PostgreSQL to compute a month's area scores. */
export interface LifeMonthScoreRow {
  areaId: number;
  areaName: string;
  areaIcon: string | null;
  areaPosition: number;
  areaWeight: number;
  metricId: number;
  metricWeight: number;
  direction: 'higher' | 'lower';
  minValue: number;
  maxValue: number;
  value: number;
}

/**
 * The writer's (`$1`) logs, in non-sensitive logs and areas still tracked, with their items done or under way that
 * began from `$2` to `$3` (days, both included): how many, and the first `$5` titles by day; the logs with the most
 * items first, at most `$4`.
 */
export const LIFE_MONTH_SQL = `
  SELECT l.id AS "logId", l.name AS "logName", l.icon AS "logIcon", COUNT(*)::int AS count,
         (array_agg(i.title ORDER BY i.occurred_on, i.id))[1:$5] AS titles
    FROM life_log_items i
    JOIN life_logs l ON l.id = i.log_id AND l.archived_at IS NULL
    JOIN life_areas a ON a.id = l.area_id AND a.user_id = $1 AND a.archived_at IS NULL AND a.sensitive = FALSE
   WHERE i.occurred_on BETWEEN $2::date AND $3::date AND i.status IN ('done', 'in_progress')
   GROUP BY l.id, l.name, l.icon, a.position, l.position
   ORDER BY COUNT(*) DESC, a.position, l.position, l.id
   LIMIT $4`;

/**
 * Every scored numeric value of the writer's (`$1`) non-archived, non-sensitive areas for the calendar month `$2..$3`
 * (daily values in the month, weekly values whose 4th day falls in the month, and monthly values on `$2`).
 */
export const LIFE_MONTH_SCORE_VALUES_SQL = `
  SELECT a.id AS "areaId", a.name AS "areaName", a.icon AS "areaIcon", a.position AS "areaPosition",
         a.score_weight AS "areaWeight", m.id AS "metricId", m.score_weight AS "metricWeight",
         m.direction, m.min_value::double precision AS "minValue", m.max_value::double precision AS "maxValue",
         v.number_value::double precision AS value
    FROM life_metric_values v
    JOIN life_metrics m ON m.id = v.metric_id
    JOIN life_areas a ON a.id = m.area_id AND a.user_id = $1 AND a.archived_at IS NULL AND a.sensitive = FALSE AND a.score_weight > 0
   WHERE v.not_applicable = FALSE
     AND v.number_value IS NOT NULL
     AND m.direction IN ('higher', 'lower')
     AND m.score_weight > 0
     AND m.type IN ('rating', 'boolean', 'frequency', 'trend', 'number', 'duration')
     AND m.min_value IS NOT NULL
     AND m.max_value IS NOT NULL
     AND m.max_value > m.min_value
     AND (
       (m.frequency = 'month' AND v.period_start = $2::date)
       OR (m.frequency = 'day' AND v.period_start BETWEEN $2::date AND $3::date)
       OR (m.frequency = 'week' AND (v.period_start + INTERVAL '3 days')::date BETWEEN $2::date AND $3::date)
     )`;

/**
 * Computes the month's area scores (0–10) and weighted life score from raw value rows, matching `lifeAreaScores.ts`:
 * each metric averages its values in the month, each area averages its metrics by `metricWeight`, and the life score
 * averages the areas by `areaWeight`. Areas are ordered highest score first, then by area position.
 */
export function computeLifeMonthScores(rows: readonly LifeMonthScoreRow[]): LifeMonthScores {
  const byArea = new Map<number, {
    areaId: number;
    areaName: string;
    areaIcon: string | null;
    areaPosition: number;
    areaWeight: number;
    metrics: Map<number, { weight: number; total: number; count: number }>;
  }>();

  for (const row of rows) {
    const span = row.maxValue - row.minValue;
    if (!(span > 0) || row.areaWeight <= 0 || row.metricWeight <= 0) continue;
    const position = Math.min(1, Math.max(0, (row.value - row.minValue) / span));
    const score = LIFE_MONTH_SCORE_MAX * (row.direction === 'lower' ? 1 - position : position);
    let area = byArea.get(row.areaId);
    if (!area) {
      area = {
        areaId: row.areaId,
        areaName: row.areaName,
        areaIcon: row.areaIcon,
        areaPosition: row.areaPosition,
        areaWeight: row.areaWeight,
        metrics: new Map(),
      };
      byArea.set(row.areaId, area);
    }
    const metric = area.metrics.get(row.metricId) ?? { weight: row.metricWeight, total: 0, count: 0 };
    metric.total += score;
    metric.count += 1;
    area.metrics.set(row.metricId, metric);
  }

  const areas: Array<LifeMonthAreaScore & { position: number; weight: number }> = [];
  for (const area of byArea.values()) {
    let weighted = 0;
    let totalWeight = 0;
    for (const metric of area.metrics.values()) {
      weighted += (metric.total / metric.count) * metric.weight;
      totalWeight += metric.weight;
    }
    if (totalWeight > 0) {
      areas.push({
        areaId: area.areaId,
        areaName: area.areaName,
        areaIcon: area.areaIcon,
        score: weighted / totalWeight,
        position: area.areaPosition,
        weight: area.areaWeight,
      });
    }
  }

  if (areas.length === 0) return { life: null, areas: [] };
  const lifeWeight = areas.reduce((sum, area) => sum + area.weight, 0);
  const life = areas.reduce((sum, area) => sum + area.score * area.weight, 0) / lifeWeight;
  areas.sort((left, right) => right.score - left.score || left.position - right.position || left.areaName.localeCompare(right.areaName));
  return {
    life,
    areas: areas.map(({ areaId, areaName, areaIcon, score }) => ({ areaId, areaName, areaIcon, score })),
  };
}
