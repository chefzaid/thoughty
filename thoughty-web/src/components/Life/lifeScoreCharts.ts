import type { LifeMetric } from '../../services/api';
import type { TranslationFunction } from '../../types';
import { monthName } from '../../utils/calendarNames';
import {
  lifeCalendarYearForRowMonth,
  lifeMonthOrder,
  lifeRowYearForMonth,
  lifeYearRowLabel,
  lifeYearStartMonth,
} from '../../utils/lifeYearStart';
import type { Language } from '../../utils/translations';
import { LIFE_SCORE_MAX, type LifeScoreBoard, type LifeScoreSpan } from './lifeAreaScores';
import type { LifeWords } from './lifeCells';
import { chartValueFormat, type LifeChartData } from './lifeCharts';
import { heatOf, heatScaleOf, type LifeHeat } from './lifeHeat';
import { monthOfPeriod } from './lifeSequence';
import { hasAverage, type LifeSeries } from './lifeStats';
import { averageText, lifePeriodText, scoreText, shortMonthText } from './lifeStatsFormat';

/**
 * What the area scores and the dashboards draw besides a metric's trend (ADR 0029 › Area scores and dashboards): the
 * scores as lines or bars, a heatmap of the areas by period or of a metric by year and month, and the wheel of life.
 */

/** Most periods labelled under a chart before only the years are. */
const LABELLED_PERIODS = 12;
const SCORE_LEVELS = [0, 2.5, 5, 7.5, 10];
const SCORE_SCALE = { low: 0, high: LIFE_SCORE_MAX } as const;

/** A score out of 10, with one decimal. */
export function scoreFormat(language: Language): (score: number) => string {
  const format = new Intl.NumberFormat(language, { maximumFractionDigits: 1, minimumFractionDigits: 1 });
  return (score) => format.format(score);
}

/** A period of a span written for the reader: Mar 2026, Quarter 1 2026, 2026. */
export function spanPeriodText(span: LifeScoreSpan, period: string, language: Language, t: TranslationFunction, short = false): string {
  if (span === 'month') return short ? shortMonthText(period, language) : lifePeriodText('month', period, language, t);
  return lifePeriodText(span, period, language, t);
}

/** The life score (first) and each area's, as lines of a chart over `periods`. */
export function scoresChart(board: LifeScoreBoard, periods: readonly string[], title: string, language: Language, t: TranslationFunction): LifeChartData {
  const format = scoreFormat(language);
  const texts = periods.map((period) => spanPeriodText(board.span, period, language, t, true));
  const yearStarts = periods.flatMap((period, index) => (index === 0 || period.slice(0, 4) !== periods[index - 1]!.slice(0, 4) ? [{ index, label: period.slice(0, 4) }] : []));
  return {
    title,
    periodHeader: t(`lifeScoresSpan_${board.span}`),
    periods: texts,
    ticks: periods.length <= LABELLED_PERIODS && board.span !== 'month' ? texts.map((label, index) => ({ index, label })) : yearStarts,
    series: [
      { key: 'life', name: t('lifeScoresLife'), values: periods.map((period) => board.life.get(period) ?? null) },
      ...board.areas.map(({ area, scores }) => ({ key: String(area.id), name: area.name, values: periods.map((period) => scores.get(period) ?? null) })),
    ],
    scale: SCORE_SCALE,
    levels: SCORE_LEVELS,
    format: (score) => t('lifeScoreOutOf', { score: format(score) }),
    formatLevel: format,
  };
}

/** Each area's score stacked per period (leaving out the combined life line so the bar height reflects the sum of areas). */
export function scoresStackedChart(board: LifeScoreBoard, periods: readonly string[], title: string, language: Language, t: TranslationFunction): LifeChartData {
  const base = scoresChart(board, periods, title, language, t);
  const series = board.areas.map(({ area, scores }) => ({
    key: String(area.id),
    name: area.name,
    values: periods.map((period) => scores.get(period) ?? null),
  }));
  const maxSum = Math.max(
    LIFE_SCORE_MAX,
    ...periods.map((_, index) => series.reduce((sum, line) => sum + Math.max(0, line.values[index] ?? 0), 0)),
  );
  const ceiling = Math.ceil(maxSum / 5) * 5;
  const step = ceiling / 4;
  return {
    ...base,
    series,
    scale: { low: 0, high: ceiling },
    levels: [0, step, step * 2, step * 3, ceiling],
  };
}

/** One slice of a pie chart: its label and positive numeric weight. */
export interface LifePieSlice {
  readonly key: string;
  readonly name: string;
  readonly value: number;
}

/** A pie/donut chart's slices, total, and value/share formatters. */
export interface LifePieData {
  readonly title: string;
  readonly subtitle?: string;
  readonly itemHeader: string;
  readonly valueHeader: string;
  readonly slices: readonly LifePieSlice[];
  readonly total: number;
  readonly formatValue: (value: number) => string;
  readonly formatShare: (share: number) => string;
}

function percentFormat(language: Language): (share: number) => string {
  const format = new Intl.NumberFormat(language, { style: 'percent', maximumFractionDigits: 0 });
  return (share) => format.format(share);
}

/** Each scored area's score for `period` as slices of a pie chart, highest first; null when none has a positive score. */
export function scoresPie(board: LifeScoreBoard, period: string, title: string, language: Language, t: TranslationFunction): LifePieData | null {
  const format = scoreFormat(language);
  const slices: LifePieSlice[] = board.areas
    .map(({ area, scores }) => ({ key: String(area.id), name: area.name, value: scores.get(period) ?? 0 }))
    .filter((slice) => slice.value > 0)
    .sort((left, right) => right.value - left.value || left.name.localeCompare(right.name));
  const total = slices.reduce((sum, slice) => sum + slice.value, 0);
  if (slices.length === 0 || !(total > 0)) return null;
  return {
    title,
    subtitle: spanPeriodText(board.span, period, language, t),
    itemHeader: t('lifeScoresArea'),
    valueHeader: t('lifePieScore'),
    slices,
    total,
    formatValue: (score) => t('lifeScoreOutOf', { score: format(score) }),
    formatShare: percentFormat(language),
  };
}

/**
 * A metric as a pie chart: discrete scales (rating, yes/no, frequency, trend) show the share of periods at each value,
 * while continuous numeric metrics show each year's share of positive values. Null when there are no positive slices.
 */
export function metricPie(series: LifeSeries, words: LifeWords, language: Language, t: TranslationFunction): LifePieData | null {
  const { metric } = series;
  if (!hasAverage(metric) || series.allTime.count === 0) return null;
  const formatShare = percentFormat(language);
  const discrete = ['rating', 'boolean', 'frequency', 'trend'].includes(metric.type);

  if (discrete) {
    const counts = new Map<number, number>();
    for (const point of series.points) {
      if (point.value === null) continue;
      counts.set(point.value, (counts.get(point.value) ?? 0) + 1);
    }
    const slices: LifePieSlice[] = [...counts.entries()]
      .sort(([left], [right]) => right - left)
      .map(([value, count]) => ({ key: String(value), name: scoreText(metric, value, words, language, t), value: count }));
    const total = slices.reduce((sum, slice) => sum + slice.value, 0);
    if (slices.length === 0 || !(total > 0)) return null;
    const countFormat = new Intl.NumberFormat(language, { maximumFractionDigits: 0 });
    return {
      title: t('lifeChartMetricTitle', { name: metric.name }),
      itemHeader: t('lifeExportValue'),
      valueHeader: t('lifePiePeriods'),
      slices,
      total,
      formatValue: (count) => countFormat.format(count),
      formatShare,
    };
  }

  const byYear = new Map<string, number>();
  for (const point of series.points) {
    if (point.value === null || !(point.value > 0)) continue;
    const year = point.period.slice(0, 4);
    byYear.set(year, (byYear.get(year) ?? 0) + point.value);
  }
  const slices: LifePieSlice[] = [...byYear.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([year, sum]) => ({ key: year, name: year, value: sum }));
  const total = slices.reduce((sum, slice) => sum + slice.value, 0);
  if (slices.length === 0 || !(total > 0)) return null;
  return {
    title: t('lifeChartMetricTitle', { name: metric.name }),
    itemHeader: t('lifeYear'),
    valueHeader: t('lifeExportValue'),
    slices,
    total,
    formatValue: (value) => averageText(metric, value, words, language, t),
    formatShare,
  };
}

/** One cell of a heatmap: its value written out and its colour, or nothing. */
export interface LifeHeatCell {
  readonly text: string | null;
  readonly heat: LifeHeat | null;
}

/** A heatmap: rows by columns of coloured cells, each with its value written in it, so it reads as a table too. */
export interface LifeHeatData {
  readonly title: string;
  /** What the rows name: an area, a year. */
  readonly rowHeader: string;
  readonly columns: readonly { readonly key: string; readonly label: string; readonly full: string }[];
  readonly rows: readonly { readonly key: string; readonly name: string; readonly cells: readonly LifeHeatCell[] }[];
}

/** The life score and each area's by period, as a heatmap from orange (low) to blue (high). */
export function scoresHeat(board: LifeScoreBoard, periods: readonly string[], title: string, language: Language, t: TranslationFunction): LifeHeatData {
  const format = scoreFormat(language);
  const cell = (score: number | undefined): LifeHeatCell => (score === undefined
    ? { text: null, heat: null }
    : { text: format(score), heat: heatOf({ direction: 'higher' }, SCORE_SCALE, score) });
  return {
    title,
    rowHeader: t('lifeScoresArea'),
    columns: periods.map((period) => ({ key: period, label: spanPeriodText(board.span, period, language, t, true), full: spanPeriodText(board.span, period, language, t) })),
    rows: [
      { key: 'life', name: t('lifeScoresLife'), cells: periods.map((period) => cell(board.life.get(period))) },
      ...board.areas.map(({ area, scores }) => ({ key: String(area.id), name: area.name, cells: periods.map((period) => cell(scores.get(period))) })),
    ],
  };
}

const average = (values: readonly number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

/**
 * A metric's values as a heatmap of years by months (by quarters for a quarterly one), each cell its value or its
 * month's average, coloured as the grids colour it; null for a yearly metric or one with no value.
 */
export function metricHeat(series: LifeSeries, words: LifeWords, language: Language, t: TranslationFunction): LifeHeatData | null {
  const { metric } = series;
  if (!hasAverage(metric) || metric.frequency === 'year' || series.allTime.count === 0) return null;
  const quarterly = metric.frequency === 'quarter';
  const grouped = new Map<string, number[]>();
  for (const point of series.points) {
    if (point.value === null) continue;
    const key = quarterly ? point.period : monthOfPeriod(metric.frequency, point.period);
    grouped.set(key, [...(grouped.get(key) ?? []), point.value]);
  }
  const cells = new Map([...grouped].map(([key, values]) => [key, average(values)] as const));
  const scale = heatScaleOf(metric, [...cells.values()]);
  const startMonth = quarterly ? 1 : lifeYearStartMonth();
  const months = lifeMonthOrder(startMonth);
  const rowYears = quarterly
    ? [...new Set([...cells.keys()].map((key) => Number(key.slice(0, 4))))].sort((left, right) => left - right)
    : [...new Set([...cells.keys()].map((key) => lifeRowYearForMonth(Number(key.slice(0, 4)), Number(key.slice(5, 7)), startMonth)))].sort((left, right) => left - right);
  const columns = quarterly
    ? [1, 2, 3, 4].map((quarter) => ({ key: `Q${quarter}`, label: t('lifeQuarterShort', { quarter }), full: t('lifeQuarterFull', { quarter }) }))
    : months.map((month) => ({ key: String(month).padStart(2, '0'), label: monthName(month, language, 'short'), full: monthName(month, language) }));
  const exact = chartValueFormat(metric, words, language, t);
  const text = (value: number) => (Number.isInteger(value) ? exact(value) : averageText(metric, value, words, language, t));
  return {
    title: t('lifeChartMetricTitle', { name: metric.name }),
    rowHeader: t('lifeYear'),
    columns,
    rows: rowYears.map((rowYear) => ({
      key: String(rowYear),
      name: quarterly ? String(rowYear) : lifeYearRowLabel(rowYear, startMonth),
      cells: columns.map((column) => {
        const key = quarterly
          ? `${rowYear}-${column.key}`
          : `${lifeCalendarYearForRowMonth(rowYear, Number(column.key), startMonth)}-${column.key}`;
        const value = cells.get(key);
        return value === undefined ? { text: null, heat: null } : { text: text(value), heat: heatOf(metric, scale, value) };
      }),
    })),
  };
}

/** The wheel of life: an axis per area, and a ring of scores per period compared. */
export interface LifeWheelData {
  readonly title: string;
  readonly axes: readonly { readonly key: string; readonly name: string }[];
  readonly rings: readonly { readonly key: string; readonly name: string; readonly values: readonly (number | null)[] }[];
  readonly format: (score: number) => string;
  /** A score or a change as a bare number. */
  readonly short: (score: number) => string;
}

/** The areas' scores in `period`, and in `compared` when given, as the wheel of life. */
export function wheelData(board: LifeScoreBoard, period: string, compared: string | null, language: Language, t: TranslationFunction): LifeWheelData {
  const format = scoreFormat(language);
  const ring = (each: string) => ({
    key: each,
    name: spanPeriodText(board.span, each, language, t),
    values: board.areas.map(({ scores }) => scores.get(each) ?? null),
  });
  return {
    title: t('lifeWheelTitle'),
    axes: board.areas.map(({ area }) => ({ key: String(area.id), name: area.name })),
    rings: compared === null ? [ring(period)] : [ring(period), ring(compared)],
    format: (score) => t('lifeScoreOutOf', { score: format(score) }),
    short: format,
  };
}

/** A metric's chart with its moving average over `window` periods beside its values: each period's mean of the last ones. */
export function withMovingAverage(chart: LifeChartData, window: number, t: TranslationFunction): LifeChartData {
  const values = chart.series[0]?.values ?? [];
  const moving = values.map((_, index) => {
    if (index + 1 < window) return null;
    const present = values.slice(index + 1 - window, index + 1).filter((value): value is number => value !== null);
    return present.length === 0 ? null : average(present);
  });
  return { ...chart, series: [...chart.series, { key: 'moving', name: t('lifeChartMovingAverage', { count: window }), values: moving }] };
}

/** Whether a metric's chart can carry a moving average: one drawn period by period, more often than yearly. */
export const canMoveAverage = (metric: Pick<LifeMetric, 'frequency'>): boolean => metric.frequency !== 'year';
