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

/** How many earlier periods still empty the check-in offers to fill, by metric, the latest first. */
export const EARLIER_PERIODS_SHOWN = 12;

/**
 * What the check-in asks for on a day: each frequency's current period, the periods just before them still empty, and
 * earlier ones still empty to back-fill.
 */
export interface CheckInPlan {
  /** The current period of each frequency (today, this week…), with its fields; frequencies without one are left out. */
  readonly current: readonly { frequency: Frequency; period: string; fields: CheckInField[] }[];
  /** The period before the current one of each metric, when it is over, tracked and still has no value. */
  readonly missing: readonly CheckInField[];
  /**
   * Earlier periods still missing, back to 1 January of the year before `today` (the values the check-in reads):
   * `EARLIER_PERIODS_SHOWN` at most per metric, the latest first, metric by metric.
   */
  readonly earlier: readonly CheckInField[];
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
 * check-in asks for), in the current period of its frequency when that period is tracked, in the one before it when
 * that one is missing, and in earlier ones still missing (to back-fill). Periods outside a metric's dates, or its area's, are never asked for (`periodInRange`). `keep`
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
  const since = `${Number(today.slice(0, 4)) - 1}-01-01`;
  const earlier = fields.flatMap((field) => {
    const found: CheckInField[] = [];
    let period = shiftPeriod(field.metric.frequency, periodOfDay(field.metric.frequency, today), -2);
    while (found.length < EARLIER_PERIODS_SHOWN && periodBounds(field.metric.frequency, period).first >= since) {
      const candidate = { ...field, period };
      if (keep.has(checkInKey(candidate)) || isMissing(candidate, values, data.values)) found.push(candidate);
      period = shiftPeriod(field.metric.frequency, period, -1);
    }
    return found;
  });
  return { current, missing, earlier };
}

/**
 * The value of each empty field of `fields` that the period before it holds, to copy as a starting point: the fields
 * whose metric has a value (or not applicable) in its previous period and none in this one.
 */
export function lastPeriodValues(fields: readonly CheckInField[], values: ReadonlyMap<string, LifeValue>): { field: CheckInField; value: LifeValue }[] {
  return fields.flatMap((field) => {
    if (values.has(checkInKey(field))) return [];
    const before = values.get(lifeCellKey(field.metric.id, shiftPeriod(field.metric.frequency, field.period, -1)));
    return before ? [{ field, value: before }] : [];
  });
}

/** The tags as typed, separated by commas: trimmed, without a leading `#`, each once. */
export function parseAreaTags(text: string): string[] {
  return [...new Set(text.split(',').map((tag) => tag.trim().replace(/^#/, '').trim()).filter(Boolean))];
}
