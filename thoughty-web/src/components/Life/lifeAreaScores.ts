import type { LifeArea, LifeMetric, LifeValue } from '../../services/api';
import { FREQUENCY_RANK } from './lifeFormulaCheck';
import { heatScaleOf, type LifeHeatScale } from './lifeHeat';
import { anchorOf } from './lifeRollups';
import { periodOfDay, periodsFrom, shiftPeriod } from './lifeSequence';
import { hasAverage } from './lifeStats';

/**
 * Area scores and the life score (ADR 0029 › Area scores and dashboards), worked out in the browser from the values the
 * writer's pages read, as the scores of one metric are. Pure functions over the API's rows, with nothing of React, so
 * they can move to a shared evaluator once the server needs them (ADR 0031 › Consequences).
 *
 * - **A metric's score** places each value on its metric's scale, from 0 for the worst end to 10 for the best, the way
 *   its direction says: a rating, how often, a trend and yes or no on their own scales, a number, a duration, a counter,
 *   a log metric or a formula when it has both ends of a range. A metric where neither way is better, a choice, a text, a
 *   roll-up and one weighing 0 have none.
 * - **An area's score** in a month, a quarter or a year is the weighted average of its metrics' scores there, each
 *   metric's being the average of its values in the period. A metric counts in periods as long as its own or longer:
 *   a daily, weekly or monthly one in a month, a quarterly one from the quarter on, a yearly one in the year. A metric
 *   with no value there is left out, so an area has a score as soon as one of its metrics has one. Archived metrics count
 *   with their values: a month of 2019 is scored with what was tracked in 2019.
 * - **The life score** is the weighted average of the areas' scores, archived areas and areas weighing 0 left out.
 */

export type LifeScoreSpan = 'month' | 'quarter' | 'year';
export const LIFE_SCORE_SPANS: readonly LifeScoreSpan[] = ['month', 'quarter', 'year'];
/** Scores run from 0 to this. */
export const LIFE_SCORE_MAX = 10;

/** The scale a metric's score reads its values on; null when it has no score. */
export function scoreScaleOf(metric: LifeMetric): LifeHeatScale | null {
  if (metric.direction === 'neutral' || metric.rollupOf || !hasAverage(metric) || (metric.scoreWeight ?? 1) === 0) return null;
  return heatScaleOf(metric, []);
}

/** Whether a metric has a score that counts in its area's. */
export const isScored = (metric: LifeMetric): boolean => scoreScaleOf(metric) !== null;

/** A value's score, from 0 (the worst end of its metric's scale) to 10 (the best). */
export function metricScore(metric: Pick<LifeMetric, 'direction'>, scale: LifeHeatScale, value: number): number {
  const position = Math.min(1, Math.max(0, (value - scale.low) / (scale.high - scale.low)));
  return LIFE_SCORE_MAX * (metric.direction === 'lower' ? 1 - position : position);
}

/** Whether a metric tracked `frequency` counts in periods of `span`: its periods are as long or shorter. */
export const countsIn = (frequency: LifeMetric['frequency'], span: LifeScoreSpan): boolean => FREQUENCY_RANK[frequency] <= FREQUENCY_RANK[span];

/** A weighted average being added up. */
interface Weighed {
  total: number;
  weight: number;
}

const add = (sums: Map<string, Weighed>, period: string, value: number, weight: number) => {
  const sum = sums.get(period) ?? { total: 0, weight: 0 };
  sum.total += value * weight;
  sum.weight += weight;
  sums.set(period, sum);
};

const averaged = (sums: ReadonlyMap<string, Weighed>): Map<string, number> =>
  new Map([...sums].flatMap(([period, sum]) => (sum.weight > 0 ? [[period, sum.total / sum.weight] as const] : [])));

/** An area's scores by period of `span`, from its metrics (archived ones included) and the values they hold. */
export function areaScores(metrics: readonly LifeMetric[], values: Iterable<LifeValue>, span: LifeScoreSpan): Map<string, number> {
  const scored = new Map(metrics.flatMap((metric) => {
    const scale = scoreScaleOf(metric);
    return scale && countsIn(metric.frequency, span) ? [[metric.id, { metric, scale }] as const] : [];
  }));
  const perMetric = new Map<number, Map<string, Weighed>>();
  for (const value of values) {
    const found = scored.get(value.metricId);
    if (!found || value.notApplicable || value.value === null) continue;
    const period = periodOfDay(span, anchorOf(found.metric.frequency, value.period));
    const sums = perMetric.get(found.metric.id) ?? new Map<string, Weighed>();
    add(sums, period, metricScore(found.metric, found.scale, value.value), 1);
    perMetric.set(found.metric.id, sums);
  }
  const area = new Map<string, Weighed>();
  for (const [metricId, sums] of perMetric) {
    const weight = scored.get(metricId)!.metric.scoreWeight ?? 1;
    for (const [period, score] of averaged(sums)) add(area, period, score, weight);
  }
  return averaged(area);
}

/** One area's scores on the board. */
export interface LifeAreaScores {
  readonly area: LifeArea;
  readonly scores: ReadonlyMap<string, number>;
}

/** Every area's scores and the life score by period of one span. */
export interface LifeScoreBoard {
  readonly span: LifeScoreSpan;
  /** From the first period with a score to the current one, in order; none without a score. */
  readonly periods: readonly string[];
  /** The areas tracked (not archived) that count, in the writer's order, with a metric that has a score. */
  readonly areas: readonly LifeAreaScores[];
  readonly life: ReadonlyMap<string, number>;
}

/**
 * The scores of the writer's areas and their life score by period of `span`, up to the one holding `today`: from every
 * metric of theirs (`metrics`, archived ones included) and every value of the areas read (`values`, formulas worked out).
 */
export function lifeScoreBoard(areas: readonly LifeArea[], metrics: readonly LifeMetric[], values: ReadonlyMap<string, LifeValue>, span: LifeScoreSpan, today: string): LifeScoreBoard {
  const counted = areas.filter((area) => !area.archived && (area.scoreWeight ?? 1) > 0);
  const all = [...values.values()];
  const current = periodOfDay(span, today);
  const rows = counted.flatMap((area) => {
    const own = metrics.filter((metric) => metric.areaId === area.id);
    if (!own.some(isScored)) return [];
    const ids = new Set(own.map((metric) => metric.id));
    const scores = areaScores(own, all.filter((value) => ids.has(value.metricId)), span);
    for (const period of [...scores.keys()]) if (period > current) scores.delete(period);
    return [{ area, scores }];
  });
  const life = new Map<string, Weighed>();
  for (const { area, scores } of rows) for (const [period, score] of scores) add(life, period, score, area.scoreWeight ?? 1);
  const lifeScores = averaged(life);
  const first = [...lifeScores.keys()].sort()[0];
  return { span, periods: first ? periodsFrom(span, first, current) : [], areas: rows, life: lifeScores };
}

/** The last `count` periods of a board, up to its current one. */
export function latestPeriods(board: LifeScoreBoard, count: number): string[] {
  return board.periods.slice(-count);
}

/** The period before `period` of the same span, for a comparison. */
export const periodBefore = (span: LifeScoreSpan, period: string): string => shiftPeriod(span, period, -1);
