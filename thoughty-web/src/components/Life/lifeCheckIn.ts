import type { LifeArea, LifeCheckIn, LifeMetric, LifeValue } from '../../services/api';
import { periodBounds, periodInRange, rangeOf } from './lifeDates';
import { periodOfDay, shiftPeriod } from './lifeSequence';
import { lifeCellKey } from './lifeValues';

type Frequency = LifeMetric['frequency'];

/** The frequencies in the order the check-in asks for them: today first, this year last. */
export const CHECK_IN_FREQUENCIES: readonly Frequency[] = ['day', 'week', 'month', 'quarter', 'year'];

/** One value the check-in asks for: a metric of an area, for one period. */
export interface CheckInField {
  readonly area: LifeArea;
  readonly metric: LifeMetric;
  readonly period: string;
}

/** The key of a field's value: its metric and period. */
export const checkInKey = (field: Pick<CheckInField, 'metric' | 'period'>): string => lifeCellKey(field.metric.id, field.period);

/** What the check-in asks for on a day: each frequency's current period, and the periods just before them still empty. */
export interface CheckInPlan {
  /** The current period of each frequency (today, this week…), with its fields; frequencies without one are left out. */
  readonly current: readonly { frequency: Frequency; period: string; fields: CheckInField[] }[];
  /** The period before the current one of each metric, when it is over, tracked and still has no value. */
  readonly missing: readonly CheckInField[];
}

/**
 * Whether a period before the current one is missing a value, as the scores count it (ADR 0029 › Scores and charts): it
 * is tracked (`periodInRange` of the metric's dates and its area's), has no row, and comes after the metric's start or,
 * with no start, after its first value. Values from before the ones read (`valueCount` beyond them) count as a first value.
 */
function isMissing(field: CheckInField, values: ReadonlyMap<string, LifeValue>, recorded: readonly LifeValue[]): boolean {
  const { area, metric, period } = field;
  const range = rangeOf(area, metric);
  if (!periodInRange(metric.frequency, period, range) || values.has(lifeCellKey(metric.id, period))) return false;
  if (range.start !== null) return true;
  const own = recorded.filter((value) => value.metricId === metric.id);
  const first = periodBounds(metric.frequency, period).first;
  return metric.valueCount > own.length || own.some((value) => periodBounds(metric.frequency, value.period).first < first);
}

/**
 * The check-in for the writer's day `today`: every metric the API sent (the tracked metrics of tracked areas that the
 * check-in asks for), in the current period of its frequency when that period is tracked, and in the one before it when
 * that one is missing. Periods outside a metric's dates, or its area's, are never asked for (`periodInRange`). `keep`
 * holds the fields (`metricId:period`) found missing when the check-in opened, so one filled since stays in place.
 */
export function checkInPlan(data: LifeCheckIn, today: string, keep: ReadonlySet<string> = new Set()): CheckInPlan {
  const areas = new Map(data.areas.map((area) => [area.id, area]));
  const values = new Map(data.values.map((value) => [lifeCellKey(value.metricId, value.period), value]));
  const fields = data.metrics.flatMap((metric) => {
    const area = areas.get(metric.areaId);
    return area ? [{ area, metric }] : [];
  });
  const current = CHECK_IN_FREQUENCIES.map((frequency) => {
    const period = periodOfDay(frequency, today);
    const due = fields
      .filter(({ area, metric }) => metric.frequency === frequency && periodInRange(frequency, period, rangeOf(area, metric)))
      .map((field) => ({ ...field, period }));
    return { frequency, period, fields: due };
  }).filter((group) => group.fields.length > 0);
  const missing = fields
    .map((field) => ({ ...field, period: shiftPeriod(field.metric.frequency, periodOfDay(field.metric.frequency, today), -1) }))
    .filter((field) => keep.has(checkInKey(field)) || isMissing(field, values, data.values));
  return { current, missing };
}

/** The tags as typed, separated by commas: trimmed, without a leading `#`, each once. */
export function parseAreaTags(text: string): string[] {
  return [...new Set(text.split(',').map((tag) => tag.trim().replace(/^#/, '').trim()).filter(Boolean))];
}
