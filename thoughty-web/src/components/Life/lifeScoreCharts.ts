import type { LifeMetric } from '../../services/api';
import type { TranslationFunction } from '../../types';
import { monthName } from '../../utils/calendarNames';
import type { Language } from '../../utils/translations';
import { LIFE_SCORE_MAX, type LifeScoreBoard, type LifeScoreSpan } from './lifeAreaScores';
import type { LifeWords } from './lifeCells';
import { chartValueFormat, type LifeChartData } from './lifeCharts';
import { heatOf, heatScaleOf, type LifeHeat } from './lifeHeat';
import { monthOfPeriod } from './lifeSequence';
import { hasAverage, type LifeSeries } from './lifeStats';
import { averageText, lifePeriodText, shortMonthText } from './lifeStatsFormat';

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
  const years = [...new Set([...cells.keys()].map((key) => key.slice(0, 4)))].sort();
  const columns = quarterly
    ? [1, 2, 3, 4].map((quarter) => ({ key: `Q${quarter}`, label: t('lifeQuarterShort', { quarter }), full: t('lifeQuarterFull', { quarter }) }))
    : Array.from({ length: 12 }, (_, index) => ({ key: String(index + 1).padStart(2, '0'), label: monthName(index + 1, language, 'short'), full: monthName(index + 1, language) }));
  const exact = chartValueFormat(metric, words, language, t);
  const text = (value: number) => (Number.isInteger(value) ? exact(value) : averageText(metric, value, words, language, t));
  return {
    title: t('lifeChartMetricTitle', { name: metric.name }),
    rowHeader: t('lifeYear'),
    columns,
    rows: years.map((year) => ({
      key: year,
      name: year,
      cells: columns.map((column) => {
        const value = cells.get(`${year}-${column.key}`);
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
