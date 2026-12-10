import type { LifeMetric, LifeValue } from '../../services/api';
import { periodBounds } from './lifeDates';
import { periodOfDay, shiftPeriod } from './lifeSequence';
import { MAX_DECIMALS } from './lifeValues';

/** How a daily or weekly metric's values roll up into each month and year (ADR 0029 › Roll-ups). */
export type LifeRollup = NonNullable<LifeMetric['rollup']>;
export const LIFE_ROLLUPS: readonly LifeRollup[] = ['average', 'sum', 'min', 'max', 'last', 'count'];
/** The periods a roll-up is shown for, in the grids and the scores. */
const ROLLED_INTO = ['month', 'year'] as const;

/** Whether a metric may roll up: tracked each day or week, and holding numbers. */
export const canRollUp = (metric: Pick<LifeMetric, 'type' | 'frequency'>): boolean =>
  (metric.frequency === 'day' || metric.frequency === 'week') && metric.type !== 'choice' && metric.type !== 'text';

/** The day a period counts by: a week's fourth day (as the grids count weeks in months), any other period's first. */
export const anchorOf = (frequency: LifeMetric['frequency'], period: string): string =>
  (frequency === 'week' ? shiftPeriod('day', period, 3) : periodBounds(frequency, period).first);

/** The roll-up of a period's values in their order: none when there are none, but a count of zero. */
export function rolledUp(rollup: LifeRollup, values: readonly number[]): number | null {
  if (rollup === 'count') return values.length;
  if (values.length === 0) return null;
  switch (rollup) {
    case 'sum':
      return values.reduce((total, value) => total + value, 0);
    case 'average':
      return values.reduce((total, value) => total + value, 0) / values.length;
    case 'min':
      return Math.min(...values);
    case 'max':
      return Math.max(...values);
    default:
      return values.at(-1)!;
  }
}

/** A roll-up's id among the area's metrics: below zero, so it never meets a metric's, one for each period it rolls into. */
const rollupId = (metric: LifeMetric, into: (typeof ROLLED_INTO)[number]) => -(metric.id * 2 + (into === 'year' ? 1 : 0));

/**
 * How a roll-up's values read: a count is a number; a sum keeps a number's or a duration's unit; an average, the lowest,
 * the highest and the latest keep a rating's scale (and the lowest, highest and latest yes or no, how often and a trend
 * theirs); anything else is a number with the metric's unit, if it has one.
 */
function rolledShape(metric: LifeMetric, rollup: LifeRollup): Pick<LifeMetric, 'type' | 'unit' | 'minValue' | 'maxValue' | 'labels' | 'scaleId'> {
  const none = { minValue: null, maxValue: null, labels: [], scaleId: null };
  if (rollup === 'count') return { ...none, type: 'number', unit: null };
  if (metric.type === 'duration') return { ...none, type: 'duration', unit: metric.unit };
  const keepsScale = rollup !== 'sum' && (metric.type === 'rating' || metric.type === 'mood' || (rollup !== 'average' && ['boolean', 'frequency', 'trend'].includes(metric.type)));
  if (keepsScale) return { type: metric.type, unit: null, minValue: metric.minValue, maxValue: metric.maxValue, labels: metric.labels, scaleId: metric.scaleId };
  return { ...none, type: 'number', unit: ['number', 'formula', 'log'].includes(metric.type) ? metric.unit : null };
}

/**
 * The roll-ups of the area's daily and weekly metrics that roll up, as metrics of their own tracked monthly and yearly,
 * shown read-only in the grids and scored like any other: named by `name` (`Steps, monthly sum`), never asked in the
 * check-in, holding no value of their own.
 */
export function rollupMetrics(metrics: readonly LifeMetric[], name: (metric: LifeMetric, rollup: LifeRollup, into: 'month' | 'year') => string): LifeMetric[] {
  return metrics.flatMap((metric) => {
    const rollup = metric.rollup;
    if (metric.archived || !rollup || !canRollUp(metric)) return [];
    return ROLLED_INTO.map((into): LifeMetric => ({
      ...metric,
      ...rolledShape(metric, rollup),
      id: rollupId(metric, into),
      name: name(metric, rollup, into),
      frequency: into,
      direction: rollup === 'count' ? 'neutral' : metric.direction,
      rollup: null,
      formula: null,
      checkIn: false,
      replacesMetricId: null,
      replacedByMetricId: null,
      valueCount: 0,
      rollupOf: { metricId: metric.id, rollup },
    }));
  });
}

/** The roll-ups' values (`rollups` from `rollupMetrics`) from their metrics' `values`: each month or year holding one. */
export function rollupValues(rollups: readonly LifeMetric[], metrics: readonly LifeMetric[], values: Iterable<LifeValue>): LifeValue[] {
  if (rollups.length === 0) return [];
  const byMetric = new Map<number, [string, number][]>();
  for (const value of values) {
    if (value.notApplicable || value.value === null) continue;
    byMetric.set(value.metricId, [...(byMetric.get(value.metricId) ?? []), [value.period, value.value]]);
  }
  return rollups.flatMap((rollup) => {
    const source = metrics.find((metric) => metric.id === rollup.rollupOf?.metricId);
    if (!source || !rollup.rollupOf) return [];
    const grouped = new Map<string, number[]>();
    for (const [period, value] of [...(byMetric.get(source.id) ?? [])].sort(([left], [right]) => left.localeCompare(right))) {
      const into = periodOfDay(rollup.frequency, anchorOf(source.frequency, period));
      grouped.set(into, [...(grouped.get(into) ?? []), value]);
    }
    return [...grouped].flatMap(([period, found]): LifeValue[] => {
      const value = rolledUp(rollup.rollupOf!.rollup, found);
      return value === null ? [] : [{ metricId: rollup.id, period, value: Number(value.toFixed(MAX_DECIMALS)), text: null, notApplicable: false, counted: false, calculated: true }];
    });
  });
}
