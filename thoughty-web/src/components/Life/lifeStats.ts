import type { LifeArea, LifeMetric, LifeValue } from '../../services/api';
import { periodInRange, rangeOf } from './lifeDates';
import { anchorOf } from './lifeRollups';
import { periodOfDay, periodsFrom, shiftPeriod, yearOfPeriod } from './lifeSequence';
import { predecessorOf } from './lifeSuccession';

/**
 * A metric's scores (ADR 0029 › Scores and charts), worked out in the browser from the values its area's grids already
 * hold: averages, lowest and highest, the share of periods at each score, runs better or worse than usual, and what is
 * missing, all time and per year. No data and not applicable are left out of averages; periods outside a metric's dates
 * (and its area's) are never missing. A metric's predecessors on the same scale and frequency count as one series with
 * it; one with another definition keeps its own scores.
 */

/** The lowest or highest value, and the latest period it was reached in. */
export interface LifeExtreme {
  readonly value: number;
  readonly period: string;
}

export interface LifeSummary {
  /** Periods with a value (a number or a choice). */
  readonly count: number;
  readonly notApplicable: number;
  /** Tracked periods, before the current one, with no data. */
  readonly missing: number;
  /** The mean of the values; null for a choice, or with no value. */
  readonly average: number | null;
  readonly lowest: LifeExtreme | null;
  readonly highest: LifeExtreme | null;
  /** The middle value (the mean of the two middle ones for an even count); null for a choice, or with no value. */
  readonly median: number | null;
  /** How far the values spread around their mean (the population's standard deviation); null with fewer than two. */
  readonly deviation: number | null;
  /** How many periods hold each value, for the metrics read on a scale of their own words or scores. */
  readonly shares: ReadonlyMap<number, number>;
}

export interface LifeYearSummary extends LifeSummary {
  readonly year: number;
}

export interface LifeQuarterSummary extends LifeSummary {
  /** `YYYY-Qn`. */
  readonly quarter: string;
}

/** Consecutive periods each better (or worse) than the series' average: from the first to the last. */
export interface LifeRun {
  readonly length: number;
  readonly first: string;
  readonly last: string;
}

/** One period of a series: its value, or null for no data or not applicable. */
export interface LifePoint {
  readonly period: string;
  readonly value: number | null;
}

/** Metrics read as one series: a metric and the predecessors on its scale, oldest first. */
export interface LifeSeries {
  /** The newest of them, whose definition reads the series. */
  readonly metric: LifeMetric;
  readonly metrics: readonly LifeMetric[];
  readonly allTime: LifeSummary;
  /** From the earliest year with a value or a tracked period. */
  readonly years: readonly LifeYearSummary[];
  /** Quarter by quarter, for a metric tracked monthly or more often (none otherwise), from the earliest. */
  readonly quarters: readonly LifeQuarterSummary[];
  /** From the first period with a value or tracked to the last, each with its value. */
  readonly points: readonly LifePoint[];
  readonly best: LifeRun | null;
  readonly worst: LifeRun | null;
}

export interface LifeMetricStats {
  readonly current: LifeSeries;
  /** The series of earlier definitions read on another scale or frequency, newest first. */
  readonly earlier: readonly LifeSeries[];
}

type Values = ReadonlyMap<string, LifeValue>;

/** The types with scores: every one but a text. */
export const hasScores = (metric: Pick<LifeMetric, 'type'>): boolean => metric.type !== 'text';
/** The types whose values are numbers to average: every one but a choice and a text. */
export const hasAverage = (metric: Pick<LifeMetric, 'type'>): boolean => metric.type !== 'text' && metric.type !== 'choice';
/** The types whose values are a scale's scores or words, so a share of periods at each one means something. */
export const hasShares = (metric: Pick<LifeMetric, 'type'>): boolean => !['number', 'duration', 'counter', 'formula', 'log', 'text', 'mood'].includes(metric.type);

/** Whether two metrics read the same values the same way: their type, frequency, range, unit and a choice's options. */
export function sameScale(left: LifeMetric, right: LifeMetric): boolean {
  const options = (metric: LifeMetric) => (metric.type === 'choice' ? metric.labels.map((option) => option.value).join(',') : '');
  return left.type === right.type && left.frequency === right.frequency && left.minValue === right.minValue
    && left.maxValue === right.maxValue && left.unit === right.unit && options(left) === options(right);
}

/** The metric and the ones it succeeds, newest first, without looping on a broken chain. */
function chainOf(metric: LifeMetric, metrics: readonly LifeMetric[]): LifeMetric[] {
  const chain = [metric];
  for (let before = predecessorOf(metric, metrics); before && !chain.includes(before); before = predecessorOf(before, metrics)) chain.push(before);
  return chain;
}

/**
 * The tracked periods of a metric that are already over and have no data, from its start (or first value). A formula,
 * a log metric and a roll-up miss nothing: a period without a value is one where what they read gives none.
 */
function missingPeriods(area: LifeArea, metric: LifeMetric, own: readonly LifeValue[], today: string): string[] {
  if (metric.type === 'formula' || metric.type === 'log' || metric.rollupOf) return [];
  const range = rangeOf(area, metric);
  const firstValue = own.map((value) => value.period).sort()[0];
  const first = range.start ? periodOfDay(metric.frequency, range.start) : firstValue;
  if (!first) return [];
  const lastOver = shiftPeriod(metric.frequency, periodOfDay(metric.frequency, today), -1);
  const lastTracked = range.end ? periodOfDay(metric.frequency, range.end) : lastOver;
  const recorded = new Set(own.map((value) => value.period));
  return periodsFrom(metric.frequency, first, lastTracked < lastOver ? lastTracked : lastOver)
    .filter((period) => !recorded.has(period) && periodInRange(metric.frequency, period, range));
}

/** Sums up some values of a series, with the periods missing among them. */
function summarize(metric: LifeMetric, values: readonly LifeValue[], missing: number): LifeSummary {
  const numbers = values.filter((value) => !value.notApplicable && value.value !== null) as (LifeValue & { value: number })[];
  const shares = new Map<number, number>();
  if (hasShares(metric)) for (const { value } of numbers) shares.set(value, (shares.get(value) ?? 0) + 1);
  let lowest: LifeExtreme | null = null;
  let highest: LifeExtreme | null = null;
  if (hasAverage(metric)) {
    for (const { value, period } of numbers) {
      if (!lowest || value < lowest.value || (value === lowest.value && period > lowest.period)) lowest = { value, period };
      if (!highest || value > highest.value || (value === highest.value && period > highest.period)) highest = { value, period };
    }
  }
  const totalWeight = numbers.reduce((sum, { coverage }) => sum + (coverage ?? 1), 0);
  const average = hasAverage(metric) && numbers.length > 0 && totalWeight > 0
    ? numbers.reduce((sum, { value, coverage }) => sum + value * (coverage ?? 1), 0) / totalWeight
    : null;
  const sorted = average === null ? [] : numbers.map(({ value }) => value).sort((left, right) => left - right);
  const middle = Math.floor(sorted.length / 2);
  let median: number | null = null;
  if (sorted.length > 0) median = sorted.length % 2 === 1 ? sorted[middle]! : (sorted[middle - 1]! + sorted[middle]!) / 2;
  const deviation = average !== null && sorted.length >= 2 && totalWeight > 0
    ? Math.sqrt(numbers.reduce((sum, { value, coverage }) => sum + (coverage ?? 1) * (value - average) ** 2, 0) / totalWeight)
    : null;
  return { count: numbers.length, notApplicable: values.length - numbers.length, missing, average, lowest, highest, median, deviation, shares };
}

/** The frequencies whose periods fall within one quarter, so they have quarterly scores. */
const BY_QUARTER: readonly LifeMetric['frequency'][] = ['day', 'week', 'month'];

/** The longest run of consecutive points whose value passes `test`, if it lasts two periods or more. */
function longestRun(points: readonly LifePoint[], test: (value: number) => boolean): LifeRun | null {
  let best: LifeRun | null = null;
  let start = -1;
  points.forEach((point, index) => {
    if (point.value === null || !test(point.value)) {
      start = -1;
      return;
    }
    if (start < 0) start = index;
    const length = index - start + 1;
    if (length >= 2 && (!best || length > best.length)) best = { length, first: points[start]!.period, last: point.period };
  });
  return best;
}

/** The best and worst runs: better or worse than the average, or for yes or no, the better or worse answer. */
function runsOf(metric: LifeMetric, points: readonly LifePoint[], average: number | null): Pick<LifeSeries, 'best' | 'worst'> {
  if (metric.direction === 'neutral' || !hasAverage(metric) || average === null) return { best: null, worst: null };
  const higher = metric.direction === 'higher';
  if (metric.type === 'boolean') {
    return { best: longestRun(points, (value) => value === (higher ? 1 : 0)), worst: longestRun(points, (value) => value === (higher ? 0 : 1)) };
  }
  const better = (value: number) => (higher ? value > average : value < average);
  const worse = (value: number) => (higher ? value < average : value > average);
  return { best: longestRun(points, better), worst: longestRun(points, worse) };
}

/** One series of metrics on the same scale: its summaries, all time and per year, its points and its runs. */
function seriesOf(area: LifeArea, metrics: readonly LifeMetric[], valuesOf: (metric: LifeMetric) => LifeValue[], today: string): LifeSeries {
  const metric = metrics.at(-1)!;
  const frequency = metric.frequency;
  // A period recorded under two of them (a value kept outside the older one's dates) counts once, as the newer one's
  const byPeriod = new Map(metrics.flatMap(valuesOf).map((value) => [value.period, value]));
  const values = [...byPeriod.values()];
  // A period both overlap (a new definition from mid-month) is missing once
  const missing = [...new Set(metrics.flatMap((each) => missingPeriods(area, each, valuesOf(each), today)))].filter((period) => !byPeriod.has(period));
  const periods = [...byPeriod.keys(), ...missing].sort();
  const points = periods.length === 0 ? [] : periodsFrom(frequency, periods[0]!, periods.at(-1)!).map((period) => {
    const value = byPeriod.get(period);
    return { period, value: value && !value.notApplicable ? value.value : null };
  });
  const yearOf = (period: string) => yearOfPeriod(frequency, period);
  const yearList = [...new Set(periods.map(yearOf))].sort((left, right) => left - right);
  const years = yearList.map((year) => ({
    year,
    ...summarize(metric, values.filter((value) => yearOf(value.period) === year), missing.filter((period) => yearOf(period) === year).length),
  }));
  const quarterOf = (period: string) => periodOfDay('quarter', anchorOf(frequency, period));
  const quarterList = BY_QUARTER.includes(frequency) ? [...new Set(periods.map(quarterOf))].sort() : [];
  const quarters = quarterList.map((quarter) => ({
    quarter,
    ...summarize(metric, values.filter((value) => quarterOf(value.period) === quarter), missing.filter((period) => quarterOf(period) === quarter).length),
  }));
  const allTime = summarize(metric, values, missing.length);
  return { metric, metrics, allTime, years, quarters, points, ...runsOf(metric, points, allTime.average) };
}

/**
 * A metric's scores, with the metrics it succeeds: those on its scale and frequency in one series with it, each other
 * definition in a series of its own.
 */
export function lifeMetricStats(area: LifeArea, metric: LifeMetric, metrics: readonly LifeMetric[], values: Values, today: string): LifeMetricStats {
  const all = [...values.values()];
  const valuesOf = (each: LifeMetric) => all.filter((value) => value.metricId === each.id);
  const groups: LifeMetric[][] = [];
  for (const each of chainOf(metric, metrics)) {
    const group = groups.at(-1);
    if (group && sameScale(group[0]!, each)) group.unshift(each);
    else groups.push([each]);
  }
  const [current, ...earlier] = groups.map((group) => seriesOf(area, group, valuesOf, today));
  return { current: current!, earlier };
}
