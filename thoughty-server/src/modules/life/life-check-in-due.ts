import { isoUtcDay as isoDay } from '@/common/utils/iso-date.util';
import type { LifeMetricFrequency } from '@/database/entities';
import { addDays, type WeekStart, weekStartOf } from '@/modules/writers-calendar/writers-calendar';

/** The first and last days (`YYYY-MM-DD`) of a period. */
export interface PeriodDays {
  start: string;
  last: string;
}

/** The days an area's or a metric's dates allow, null for no bound on that side. */
export interface TrackedRange {
  start: string | null;
  end: string | null;
}

const pad = (value: number) => String(value).padStart(2, '0');

/**
 * The period of a frequency that holds `day`, in the writer's own calendar: the day itself, its week (from the writer's
 * week start), its month, quarter or year.
 */
export function periodAround(frequency: LifeMetricFrequency, day: string, weekStart: WeekStart): PeriodDays {
  const year = Number(day.slice(0, 4));
  const month = Number(day.slice(5, 7));
  const monthsEnd = (last: number) => isoDay(new Date(Date.UTC(year, last, 0)));
  switch (frequency) {
    case 'day':
      return { start: day, last: day };
    case 'week': {
      const start = weekStartOf(day, weekStart);
      return { start, last: addDays(start, 6) };
    }
    case 'month':
      return { start: `${year}-${pad(month)}-01`, last: monthsEnd(month) };
    case 'quarter': {
      const first = Math.floor((month - 1) / 3) * 3 + 1;
      return { start: `${year}-${pad(first)}-01`, last: monthsEnd(first + 2) };
    }
    default:
      return { start: `${year}-01-01`, last: `${year}-12-31` };
  }
}

/** The later of two starts and the earlier of two ends: a metric is tracked only while its area is too. */
export function trackedRange(area: TrackedRange, metric: TrackedRange): TrackedRange {
  const starts = [area.start, metric.start].filter((day): day is string => day !== null).sort();
  const ends = [area.end, metric.end].filter((day): day is string => day !== null).sort();
  return { start: starts.at(-1) ?? null, end: ends[0] ?? null };
}

/** Whether any day of the period falls within the range, so the period is tracked (the web's `periodInRange`). */
export const periodTracked = (period: PeriodDays, range: TrackedRange): boolean =>
  (range.start === null || period.last >= range.start) && (range.end === null || period.start <= range.end);

/** A metric the check-in asks for, with its area's and its own dates. */
export interface CheckInMetric {
  id: number;
  frequency: LifeMetricFrequency;
  area: TrackedRange;
  own: TrackedRange;
}

/**
 * What the check-in reminder asks for on `day`: each metric whose period ends that day, is tracked, and has no value
 * yet (`recorded` holds `metricId:periodStart` of the values there are). A daily metric is due every day, a weekly one
 * on the last day of the writer's week (Sunday for weeks from Monday), a monthly one on the month's last day, and so on.
 */
export function dueOn(day: string, metrics: readonly CheckInMetric[], recorded: ReadonlySet<string>, weekStart: WeekStart): CheckInMetric[] {
  return metrics.filter((metric) => {
    const period = periodAround(metric.frequency, day, weekStart);
    return period.last === day
      && periodTracked(period, trackedRange(metric.area, metric.own))
      && !recorded.has(`${metric.id}:${period.start}`);
  });
}
