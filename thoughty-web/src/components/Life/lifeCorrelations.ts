import type { LifeArea, LifeMetric, LifeValue, MentionsByMonth } from '../../services/api';
import type { StatsData } from '../Stats/emptyStats';
import { countsIn, type LifeScoreSpan } from './lifeAreaScores';
import { anchorOf } from './lifeRollups';
import { periodOfDay, periodsFrom, shiftPeriod } from './lifeSequence';
import { hasAverage } from './lifeStats';

/**
 * Correlations across Life tracking and the journal (ADR 0029 › Correlations), worked out in the browser from the values
 * the areas' pages read and the journal's statistics, without AI. Pure functions over the API's rows, with nothing of
 * React, like the area scores.
 *
 * - **A series** is one thing measured period by period: a metric holding numbers (its values averaged in each month,
 *   quarter or year), the journal's average mood, its writing days and words, or the entries carrying one of its most
 *   used tags. Counts are zero in a period without any, from the journal's first period on; averages are missing there.
 * - **A correlation** is Pearson's r between two series over the periods both have, from -1 (one high when the other is
 *   low) to 1 (high together), kept only with at least {@link FEWEST_PAIRS} periods and when neither series is flat.
 *   It says that two things moved together, never that one caused the other.
 */

/** A correlation needs this many periods where both series have a value. */
export const FEWEST_PAIRS = 6;
/** The journal's most used tags that get a series of their own. */
export const TAG_SERIES = 5;
/** A link this strong or stronger (either way) is worth telling. */
export const TOLD_STRENGTH = 0.3;

export type CorrelationSource = 'metric' | 'mood' | 'writingDays' | 'words' | 'tag' | 'person';

/** One thing measured period by period. */
export interface CorrelationSeries {
  /** `metric:12`, `mood`, `writingDays`, `words`, `tag:work` or `person:4`. */
  readonly key: string;
  readonly source: CorrelationSource;
  /** The metric's, the tag's or the person's name; the journal's own are named by the page. */
  readonly name: string;
  /** The metric's area, or null for the journal. */
  readonly areaId: number | null;
  /** Which way is better: a metric's direction, higher for the mood, neither for counts. */
  readonly direction: LifeMetric['direction'];
  readonly values: ReadonlyMap<string, number>;
}

/** Two series compared: r, and how many periods it was read over. */
export interface Correlation {
  readonly r: number;
  readonly count: number;
}

export type CorrelationStrength = 'none' | 'weak' | 'moderate' | 'strong';

/** How strong a correlation is, by the usual thresholds of 0.1, 0.3 and 0.5 either way. */
export function strengthOf(r: number): CorrelationStrength {
  const size = Math.abs(r);
  if (size >= 0.5) return 'strong';
  if (size >= TOLD_STRENGTH) return 'moderate';
  return size >= 0.1 ? 'weak' : 'none';
}

/** The average of each period's numbers. */
function averages(sums: ReadonlyMap<string, readonly number[]>): Map<string, number> {
  return new Map([...sums].map(([period, numbers]) => [period, numbers.reduce((total, number) => total + number, 0) / numbers.length]));
}

const push = (sums: Map<string, number[]>, period: string, value: number) => {
  const numbers = sums.get(period);
  if (numbers) numbers.push(value);
  else sums.set(period, [value]);
};

/** Whether a metric can be compared in periods of `span`: it holds numbers and is tracked as often or more. */
export const isCorrelated = (metric: LifeMetric, span: LifeScoreSpan): boolean =>
  !metric.archived && !metric.rollupOf && hasAverage(metric) && countsIn(metric.frequency, span);

/**
 * A series per metric holding numbers of the tracked (not archived) areas, in the writer's order: each one's values
 * averaged in each period of `span` (a daily metric's days in their month), not applicable and empty values left out.
 */
export function metricSeries(areas: readonly LifeArea[], metrics: readonly LifeMetric[], values: ReadonlyMap<string, LifeValue>, span: LifeScoreSpan): CorrelationSeries[] {
  const tracked = new Set(areas.filter((area) => !area.archived).map((area) => area.id));
  const compared = metrics.filter((metric) => tracked.has(metric.areaId) && isCorrelated(metric, span));
  const byId = new Map(compared.map((metric) => [metric.id, new Map<string, number[]>()] as const));
  const frequencies = new Map(compared.map((metric) => [metric.id, metric.frequency] as const));
  for (const value of values.values()) {
    const sums = byId.get(value.metricId);
    if (!sums || value.notApplicable || value.value === null) continue;
    push(sums, periodOfDay(span, anchorOf(frequencies.get(value.metricId)!, value.period)), value.value);
  }
  const order = new Map(areas.map((area, index) => [area.id, index] as const));
  return compared
    .map((metric) => ({ metric, values: averages(byId.get(metric.id)!) }))
    .filter((series) => series.values.size > 0)
    .sort((left, right) => (order.get(left.metric.areaId)! - order.get(right.metric.areaId)!) || (left.metric.position - right.metric.position))
    .map(({ metric, values: averaged }) => ({ key: `metric:${metric.id}`, source: 'metric', name: metric.name, areaId: metric.areaId, direction: metric.direction, values: averaged }));
}

/** Counts per period from the journal's first one to `today`'s, zero where there is none. */
function counted(span: LifeScoreSpan, counts: Iterable<readonly [string, number]>, first: string, today: string): Map<string, number> {
  const series = new Map<string, number>(periodsFrom(span, periodOfDay(span, first), periodOfDay(span, today)).map((period) => [period, 0]));
  for (const [day, count] of counts) {
    const period = periodOfDay(span, day);
    if (series.has(period)) series.set(period, series.get(period)! + count);
  }
  return series;
}

/**
 * The journal's series in periods of `span` up to `today`: its average mood (each month's weighed by its entries with a
 * mood), its writing days and words, and the entries carrying each of its {@link TAG_SERIES} most used tags.
 */
export function journalSeries(stats: StatsData, span: LifeScoreSpan, today: string): CorrelationSeries[] {
  const days = Object.keys(stats.thoughtsPerDay).sort((left, right) => left.localeCompare(right));
  const first = days[0];
  if (!first) return [];
  const series: CorrelationSeries[] = [];
  const moods = new Map<string, { total: number; entries: number }>();
  for (const month of stats.moods.months) {
    const period = periodOfDay(span, `${month.month}-01`);
    const sum = moods.get(period) ?? { total: 0, entries: 0 };
    sum.total += month.average * month.entries;
    sum.entries += month.entries;
    moods.set(period, sum);
  }
  const mood = new Map([...moods].flatMap(([period, sum]) => (sum.entries > 0 ? [[period, sum.total / sum.entries] as const] : [])));
  if (mood.size > 0) series.push({ key: 'mood', source: 'mood', name: '', areaId: null, direction: 'higher', values: mood });
  series.push(
    { key: 'writingDays', source: 'writingDays', name: '', areaId: null, direction: 'neutral', values: counted(span, days.map((day) => [day, 1] as const), first, today) },
    { key: 'words', source: 'words', name: '', areaId: null, direction: 'neutral', values: counted(span, Object.entries(stats.wordsPerDay), first, today) },
  );
  const tags = Object.entries(stats.thoughtsPerTag).sort(([leftTag, left], [rightTag, right]) => right - left || leftTag.localeCompare(rightTag)).slice(0, TAG_SERIES);
  for (const [tag] of tags) {
    const months = Object.entries(stats.tagsPerMonth).map(([month, perTag]) => [`${month}-01`, perTag[tag] ?? 0] as const);
    series.push({ key: `tag:${tag}`, source: 'tag', name: tag, areaId: null, direction: 'neutral', values: counted(span, months, first, today) });
  }
  return series;
}

/** The day of the journal's first entry, or null without one. */
export function journalFirstDay(stats: StatsData): string | null {
  const days = Object.keys(stats.thoughtsPerDay).sort((left, right) => left.localeCompare(right));
  return days[0] ?? null;
}

/**
 * A series per person of the writer's most mentioned (`GET /api/people/mentions-by-month`): the entries mentioning them
 * in each period, zero from the journal's first period (`first`) on.
 */
export function peopleSeries(people: MentionsByMonth['people'], first: string | null, span: LifeScoreSpan, today: string): CorrelationSeries[] {
  if (!first) return [];
  return people.map((person) => ({
    key: `person:${person.personId}`,
    source: 'person',
    name: person.name,
    areaId: null,
    direction: 'neutral',
    values: counted(span, person.months.map((month) => [`${month.month}-01`, month.entries] as const), first, today),
  }));
}

/** The periods both series have a value, in order, with both values. */
export function pairedValues(x: CorrelationSeries, y: CorrelationSeries): { period: string; x: number; y: number }[] {
  return [...x.values].flatMap(([period, value]) => {
    const other = y.values.get(period);
    return other === undefined ? [] : [{ period, x: value, y: other }];
  }).sort((left, right) => left.period.localeCompare(right.period));
}

/** Pearson's r over the pairs, or null with fewer than {@link FEWEST_PAIRS} or a flat series. */
export function pearson(pairs: readonly { x: number; y: number }[]): Correlation | null {
  const count = pairs.length;
  if (count < FEWEST_PAIRS) return null;
  const meanX = pairs.reduce((total, pair) => total + pair.x, 0) / count;
  const meanY = pairs.reduce((total, pair) => total + pair.y, 0) / count;
  let covariance = 0;
  let spreadX = 0;
  let spreadY = 0;
  for (const { x, y } of pairs) {
    covariance += (x - meanX) * (y - meanY);
    spreadX += (x - meanX) ** 2;
    spreadY += (y - meanY) ** 2;
  }
  if (spreadX === 0 || spreadY === 0) return null;
  return { r: Math.max(-1, Math.min(1, covariance / Math.sqrt(spreadX * spreadY))), count };
}

/** A pair's key: the same whichever way round in the same period, `x` first with a lag (`x` then `y` later). */
export const pairKey = (x: CorrelationSeries, y: CorrelationSeries, lag = 0): string =>
  (lag === 0 ? [x.key, y.key].sort((left, right) => left.localeCompare(right)).join('|') : `${x.key}>${y.key}`);

/**
 * A series moved `by` periods of `span` (its value of March under February for -1), so that pairing another series
 * with it compares each period with a later one of this series: a lag.
 */
export function shiftedSeries(series: CorrelationSeries, span: LifeScoreSpan, by: number): CorrelationSeries {
  if (by === 0) return series;
  return { ...series, values: new Map([...series.values].map(([period, value]) => [shiftPeriod(span, period, by), value])) };
}

/** The correlation of two series. */
export const correlate = (x: CorrelationSeries, y: CorrelationSeries): Correlation | null => pearson(pairedValues(x, y));

/** The straight line closest to the pairs (least squares), as its slope and its value at x = 0; null when x is flat. */
export function bestFit(pairs: readonly { x: number; y: number }[]): { slope: number; intercept: number } | null {
  if (pairs.length < 2) return null;
  const meanX = pairs.reduce((total, pair) => total + pair.x, 0) / pairs.length;
  const meanY = pairs.reduce((total, pair) => total + pair.y, 0) / pairs.length;
  const spread = pairs.reduce((total, pair) => total + (pair.x - meanX) ** 2, 0);
  if (spread === 0) return null;
  const slope = pairs.reduce((total, pair) => total + (pair.x - meanX) * (pair.y - meanY), 0) / spread;
  return { slope, intercept: meanY - slope * meanX };
}

/** Two series worth telling about, and how they move together: `x` in a period, `y` in the same one or `lag` after. */
export interface CorrelationLink extends Correlation {
  readonly x: CorrelationSeries;
  readonly y: CorrelationSeries;
  readonly lag: number;
}

/** The journal's writing days and words follow each other by nature: a link between them tells nothing. */
const ACTIVITY: ReadonlySet<CorrelationSource> = new Set(['writingDays', 'words']);

/**
 * The strongest links between any two series, at least {@link TOLD_STRENGTH} either way, strongest first (then those
 * read over more periods), up to `limit`. Two metrics of different areas, a metric and the journal, and the journal's
 * mood and tags all count; the journal's writing days against its words do not. With a `lag`, each series in a period
 * is compared with every other `lag` periods of `span` later, both ways round.
 */
export function strongestLinks(series: readonly CorrelationSeries[], limit: number, lag = 0, span: LifeScoreSpan = 'month'): CorrelationLink[] {
  const links: CorrelationLink[] = [];
  const later = new Map(series.map((each) => [each.key, shiftedSeries(each, span, -lag)] as const));
  series.forEach((x, index) => {
    for (const y of lag === 0 ? series.slice(index + 1) : series.filter((other) => other.key !== x.key)) {
      if (ACTIVITY.has(x.source) && ACTIVITY.has(y.source)) continue;
      const found = correlate(x, later.get(y.key)!);
      if (found && Math.abs(found.r) >= TOLD_STRENGTH) links.push({ ...found, x, y, lag });
    }
  });
  links.sort((left, right) => Math.abs(right.r) - Math.abs(left.r) || right.count - left.count);
  return links.slice(0, limit);
}
