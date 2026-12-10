import type { LifeScoreSpan } from './lifeAreaScores';
import { pairedValues, type CorrelationLink, type CorrelationSeries } from './lifeCorrelations';
import { periodOfDay, shiftPeriod } from './lifeSequence';

/**
 * Insights in plain language (ADR 0029 › Correlations), without AI, from the series the correlations page compares:
 * what a strong link means in numbers, a latest value far from the usual, and a run getting better or worse. Pure
 * functions over correlation series, like the correlations.
 */

/** A latest value this many standard deviations from the earlier ones is unusual. */
export const UNUSUAL_DEVIATIONS = 2;
/** A value needs this many earlier ones before it can be unusual. */
export const FEWEST_EARLIER = 6;
/** A run tells from this many changes the same way in a row. */
export const SHORTEST_RUN = 3;
/** Each side of a split needs this many periods. */
const FEWEST_EACH_SIDE = 3;

/** Whether a change is for the better, the worse, or neither (a series where neither way is better). */
export type Tone = 'better' | 'worse' | 'neutral';

const toneOf = (series: CorrelationSeries, rising: boolean): Tone => {
  if (series.direction === 'neutral') return 'neutral';
  return rising === (series.direction === 'higher') ? 'better' : 'worse';
};

/** In periods when `x` was above its median, `y` averaged `above`; in the others, `below`. */
export interface SplitInsight {
  readonly kind: 'split';
  readonly x: CorrelationSeries;
  readonly y: CorrelationSeries;
  readonly threshold: number;
  readonly above: number;
  readonly below: number;
}

/** The latest value of a series, far above or below its earlier ones. */
export interface UnusualInsight {
  readonly kind: 'unusual';
  readonly series: CorrelationSeries;
  readonly period: string;
  readonly value: number;
  readonly average: number;
  readonly high: boolean;
  readonly tone: Tone;
}

/** A series rising or falling `count` periods in a row up to its latest, from `from` to `to`. */
export interface RunInsight {
  readonly kind: 'run';
  readonly series: CorrelationSeries;
  readonly count: number;
  readonly from: number;
  readonly to: number;
  readonly rising: boolean;
  readonly tone: Tone;
}

export type LifeInsight = SplitInsight | UnusualInsight | RunInsight;

const average = (values: readonly number[]) => values.reduce((total, value) => total + value, 0) / values.length;

/** The middle value (the lower of the two middle ones for an even count), so the periods above it are half or fewer. */
function median(values: readonly number[]): number {
  const sorted = [...values].sort((left, right) => left - right);
  return sorted[Math.floor((sorted.length - 1) / 2)]!;
}

/** What a link means in numbers: `y`'s average in the periods `x` was above its median, and in the others. */
export function splitOf(link: Pick<CorrelationLink, 'x' | 'y'>): SplitInsight | null {
  const pairs = pairedValues(link.x, link.y);
  if (pairs.length === 0) return null;
  const threshold = median(pairs.map((pair) => pair.x));
  const above = pairs.filter((pair) => pair.x > threshold).map((pair) => pair.y);
  const below = pairs.filter((pair) => pair.x <= threshold).map((pair) => pair.y);
  if (above.length < FEWEST_EACH_SIDE || below.length < FEWEST_EACH_SIDE) return null;
  return { kind: 'split', x: link.x, y: link.y, threshold, above: average(above), below: average(below) };
}

/** The periods of a series up to the one holding `today`, in order, with their values. */
function recentValues(series: CorrelationSeries, span: LifeScoreSpan, today: string): { period: string; value: number }[] {
  const current = periodOfDay(span, today);
  return [...series.values]
    .filter(([period]) => period <= current)
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([period, value]) => ({ period, value }));
}

/**
 * The latest value of a series when it is {@link UNUSUAL_DEVIATIONS} standard deviations or more from its earlier ones
 * (at least {@link FEWEST_EARLIER}), and from the current period or the one before, so it is news.
 */
export function unusualLatest(series: CorrelationSeries, span: LifeScoreSpan, today: string): UnusualInsight | null {
  const values = recentValues(series, span, today);
  const latest = values.at(-1);
  const current = periodOfDay(span, today);
  if (!latest || (latest.period !== current && latest.period !== shiftPeriod(span, current, -1))) return null;
  const earlier = values.slice(0, -1).map((each) => each.value);
  if (earlier.length < FEWEST_EARLIER) return null;
  const mean = average(earlier);
  const deviation = Math.sqrt(average(earlier.map((value) => (value - mean) ** 2)));
  if (deviation === 0 || Math.abs(latest.value - mean) < UNUSUAL_DEVIATIONS * deviation) return null;
  const high = latest.value > mean;
  return { kind: 'unusual', series, period: latest.period, value: latest.value, average: mean, high, tone: toneOf(series, high) };
}

/**
 * The run of changes the same way up to a series' latest period, when it is {@link SHORTEST_RUN} or longer, each period
 * right after the one before (a gap ends it) and the latest from the current period or the one before.
 */
export function latestRun(series: CorrelationSeries, span: LifeScoreSpan, today: string): RunInsight | null {
  const values = recentValues(series, span, today);
  const current = periodOfDay(span, today);
  const latest = values.at(-1);
  if (!latest || (latest.period !== current && latest.period !== shiftPeriod(span, current, -1))) return null;
  let count = 0;
  let rising: boolean | null = null;
  for (let index = values.length - 1; index > 0; index -= 1) {
    const after = values[index]!;
    const before = values[index - 1]!;
    if (shiftPeriod(span, before.period, 1) !== after.period || after.value === before.value) break;
    const up = after.value > before.value;
    if (rising !== null && up !== rising) break;
    rising = up;
    count += 1;
  }
  if (rising === null || count < SHORTEST_RUN) return null;
  return { kind: 'run', series, count, from: values[values.length - 1 - count]!.value, to: latest.value, rising, tone: toneOf(series, rising) };
}

/**
 * The page's insights, worse news first: latest values out of the usual and runs, for every series with a better way
 * (a count rising or falling is no news), then what the strongest links in the same period mean in numbers, up to
 * `limit`.
 */
export function lifeInsights(series: readonly CorrelationSeries[], links: readonly CorrelationLink[], span: LifeScoreSpan, today: string, limit: number): LifeInsight[] {
  const directed = series.filter((each) => each.direction !== 'neutral');
  const alerts: (UnusualInsight | RunInsight)[] = directed.flatMap((each) => [unusualLatest(each, span, today), latestRun(each, span, today)].filter((found) => found !== null));
  const rank: Record<Tone, number> = { worse: 0, better: 1, neutral: 2 };
  alerts.sort((left, right) => rank[left.tone] - rank[right.tone]);
  const splits = links.filter((link) => link.lag === 0).map(splitOf).filter((found) => found !== null);
  return [...alerts, ...splits].slice(0, limit);
}
