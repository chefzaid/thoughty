import type { LifeMetric } from '../../services/api';
import type { TranslationFunction } from '../../types';
import type { Language } from '../../utils/translations';
import { TREND_MARKS, type LifeWords } from './lifeCells';
import { periodBounds } from './lifeDates';
import { heatScaleOf, type LifeHeatScale } from './lifeHeat';
import { monthOfPeriod, periodsFrom, yearOfPeriod } from './lifeSequence';
import { hasAverage, type LifeMetricStats, type LifeSeries } from './lifeStats';
import { averageText, lifePeriodText, scaleText, scoreText, shareText, shortMonthText } from './lifeStatsFormat';
import { lifeNumberFormat } from './lifeValues';

/**
 * What the trend charts draw (ADR 0029 › Scores and charts): a metric's values over time with its yearly average, and
 * an area's metrics on the same scale side by side, one line each, by year.
 */

/** One line of a chart: a value (or null, a gap) for each of the chart's periods. */
export interface LifeChartSeries {
  readonly key: string;
  readonly name: string;
  readonly values: readonly (number | null)[];
}

export interface LifeChartData {
  readonly title: string;
  readonly periodHeader: string;
  readonly periods: readonly string[];
  readonly ticks: readonly { readonly index: number; readonly label: string }[];
  readonly series: readonly LifeChartSeries[];
  readonly scale: LifeHeatScale;
  readonly levels: readonly number[];
  readonly format: (value: number) => string;
  readonly formatLevel: (value: number) => string;
  /** Each period's first and last days, so state spans and life events can be placed on the chart. */
  readonly bounds?: readonly { readonly first: string; readonly last: string }[];
}

/** Most of the year labels under a chart, so they do not overlap on a phone. */
const MOST_YEAR_TICKS = 8;

const average = (values: readonly number[]): number | null => (values.length === 0 ? null : values.reduce((sum, value) => sum + value, 0) / values.length);

/** The span of a chart: the metric's scale, or the values drawn with a little room, never a single value. */
function chartScale(metric: LifeMetric, drawn: readonly number[]): LifeHeatScale {
  const ranged = ['number', 'duration', 'counter', 'formula', 'log'].includes(metric.type) ? null : heatScaleOf(metric, drawn);
  if (ranged) return ranged;
  const low = drawn.length > 0 ? Math.min(...drawn) : 0;
  const high = drawn.length > 0 ? Math.max(...drawn) : 1;
  const room = high > low ? (high - low) * 0.1 : Math.max(1, Math.abs(low) * 0.1);
  return { low: low - room, high: high + room };
}

/** The values a chart marks with a line: each score of a short scale, or five even steps. */
function levelsOf(metric: LifeMetric, scale: LifeHeatScale): number[] {
  if (metric.type === 'boolean') return [0, 0.5, 1];
  if (['rating', 'frequency', 'trend'].includes(metric.type) && scale.high - scale.low <= 10) {
    return Array.from({ length: scale.high - scale.low + 1 }, (_, index) => scale.low + index);
  }
  return Array.from({ length: 5 }, (_, index) => scale.low + ((scale.high - scale.low) * index) / 4);
}

/** A value drawn: as recorded when it is one of the metric's own (5 · Excellent, Yes), as an average otherwise. */
export function chartValueFormat(metric: LifeMetric, words: LifeWords, language: Language, t: TranslationFunction): (value: number) => string {
  return (value) => (Number.isInteger(value) ? scoreText(metric, value, words, language, t) : averageText(metric, value, words, language, t));
}

/** A level on a chart's side, short: a number, a trend's mark, a word of how often, or a share of yes. */
function levelFormat(metric: LifeMetric, words: LifeWords, language: Language): (value: number) => string {
  const compact = new Intl.NumberFormat(language, { maximumFractionDigits: 1, notation: 'compact' });
  switch (metric.type) {
    case 'boolean':
      return (value) => shareText(value, language);
    case 'trend':
      return (value) => TREND_MARKS[value + 2] ?? compact.format(value);
    case 'frequency':
      return (value) => words.frequency[value] ?? compact.format(value);
    case 'rating':
      return lifeNumberFormat(language);
    default:
      return (value) => compact.format(value);
  }
}

/** Years labelled under a chart of `count` periods, where each starts, at most `MOST_YEAR_TICKS` of them. */
function yearTicks(starts: readonly { index: number; label: string }[]): { index: number; label: string }[] {
  const every = Math.ceil(starts.length / MOST_YEAR_TICKS);
  return starts.filter((_, position) => position % every === 0);
}

/**
 * A metric's chart: each period's value (each month's average for a daily or weekly metric) and the yearly average
 * beside it, or for a yearly metric, its values alone.
 */
export function metricChart(series: LifeSeries, words: LifeWords, language: Language, t: TranslationFunction): LifeChartData | null {
  const { metric } = series;
  if (!hasAverage(metric) || series.allTime.count === 0) return null;
  const frequency = metric.frequency;
  const byMonth = frequency === 'day' || frequency === 'week';
  let periods: string[];
  let values: (number | null)[];
  if (byMonth) {
    const months = new Map<string, number[]>();
    for (const point of series.points) {
      const month = monthOfPeriod(frequency, point.period);
      months.set(month, [...(months.get(month) ?? []), ...(point.value === null ? [] : [point.value])]);
    }
    const named = [...months.keys()].sort();
    periods = periodsFrom('month', named[0]!, named.at(-1)!);
    values = periods.map((month) => average(months.get(month) ?? []));
  } else {
    periods = series.points.map((point) => point.period);
    values = series.points.map((point) => point.value);
  }
  const yearOf = (period: string) => (byMonth ? Number(period.slice(0, 4)) : yearOfPeriod(frequency, period));
  const yearly = new Map(series.years.map((year) => [year.year, year.average]));
  const lines: LifeChartSeries[] = [{ key: 'values', name: byMonth ? t('lifeChartMonthlyAverage') : metric.name, values }];
  if (frequency !== 'year') lines.push({ key: 'yearly', name: t('lifeChartYearlyAverage'), values: periods.map((period) => yearly.get(yearOf(period)) ?? null) });
  const starts = periods.flatMap((period, index) => (index === 0 || yearOf(period) !== yearOf(periods[index - 1]!) ? [{ index, label: String(yearOf(period)) }] : []));
  const scale = chartScale(metric, values.filter((value): value is number => value !== null));
  return {
    title: t('lifeChartMetricTitle', { name: metric.name }),
    periodHeader: frequency === 'year' ? t('lifeYear') : t('lifeChartPeriod'),
    periods: periods.map((period) => (byMonth ? shortMonthText(period, language) : lifePeriodText(frequency, period, language, t))),
    ticks: yearTicks(starts),
    series: lines,
    scale,
    levels: levelsOf(metric, scale),
    format: chartValueFormat(metric, words, language, t),
    formatLevel: levelFormat(metric, words, language),
    bounds: periods.map((period) => periodBounds(byMonth ? 'month' : frequency, period)),
  };
}

/** A key that is the same for metrics on the same scale, whatever how often they are tracked. */
const scaleKey = (metric: LifeMetric) => [metric.type, metric.minValue, metric.maxValue, metric.unit].join('|');

/**
 * The area's charts: for each scale two metrics or more share (all the ratings from 1 to 5, say), their yearly averages
 * side by side, a line per metric, with the metrics they succeed on that scale.
 */
export function areaCharts(stats: readonly LifeMetricStats[], words: LifeWords, language: Language, t: TranslationFunction): LifeChartData[] {
  const groups = new Map<string, LifeSeries[]>();
  for (const { current } of stats) {
    if (!hasAverage(current.metric) || current.allTime.count === 0) continue;
    const key = scaleKey(current.metric);
    groups.set(key, [...(groups.get(key) ?? []), current]);
  }
  return [...groups.values()].filter((group) => group.length >= 2).map((group) => {
    const metric = group[0]!.metric;
    const averaged = group.flatMap((series) => series.years.filter((year) => year.average !== null).map((year) => year.year));
    const first = Math.min(...averaged);
    const years = Array.from({ length: Math.max(...averaged) - first + 1 }, (_, index) => first + index);
    const lines = group.map((series) => {
      const byYear = new Map(series.years.map((year) => [year.year, year.average]));
      return { key: String(series.metric.id), name: series.metric.name, values: years.map((year) => byYear.get(year) ?? null) };
    });
    const scale = chartScale(metric, lines.flatMap((line) => line.values.filter((value): value is number => value !== null)));
    return {
      title: t('lifeChartAreaTitle', { scale: scaleText(metric, language, t) }),
      periodHeader: t('lifeYear'),
      periods: years.map(String),
      ticks: yearTicks(years.map((year, index) => ({ index, label: String(year) }))),
      series: lines,
      scale,
      levels: levelsOf(metric, scale),
      // Metrics on one scale may each have words of their own: the lines read as numbers
      format: (value: number) => averageText({ ...metric, labels: [] }, value, words, language, t),
      formatLevel: levelFormat(metric, words, language),
      bounds: years.map((year) => periodBounds('year', String(year))),
    };
  });
}
