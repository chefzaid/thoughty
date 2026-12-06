import type { LifeMetric, LifeValue } from '../../services/api';
import { weekdaysFrom } from '../../utils/writersCalendar';
import { periodBounds, periodInRange, type LifeRange } from './lifeDates';
import { periodOfDay, periodsFrom, shiftPeriod } from './lifeSequence';
import { lifeCellKey } from './lifeValues';

/**
 * The typical week program (ADR 0029 › Goals, targets and habits): the days of the week each metric is planned on, and
 * how the plan compares with what happened. A daily yes or no is planned as yes on its days; a number of days counted
 * weekly or less often (lifting days each month) is planned as many days as its days of the week in each period.
 */

/** Days of the week as the API names them: ISO's 1 for Monday to 7 for Sunday. */
export const ISO_WEEKDAYS = [1, 2, 3, 4, 5, 6, 7] as const;
/** How many periods, the current one last, the plan is compared with for a count of days. */
export const PLAN_PERIODS_SHOWN = 6;

const DAY_MS = 86_400_000;

/** A `Date#getUTCDay` number (0 = Sunday) as ISO numbers it (7 = Sunday). */
export const isoWeekday = (utcDay: number): number => (utcDay === 0 ? 7 : utcDay);
/** The ISO weekday of a day (`YYYY-MM-DD`). */
export const isoWeekdayOf = (day: string): number => isoWeekday(new Date(`${day}T00:00:00Z`).getUTCDay());

/** The seven ISO weekdays in the writer's order, from their first day of the week. */
export const isoWeekdaysInOrder = (): number[] => weekdaysFrom().map(isoWeekday);

/** Whether a metric can be planned on days of the week: a daily yes or no, or a number of days counted weekly or less often. */
export const canBePlanned = (metric: Pick<LifeMetric, 'type' | 'frequency'>): boolean =>
  (metric.type === 'boolean' && metric.frequency === 'day') || (['number', 'counter', 'log', 'formula'].includes(metric.type) && metric.frequency !== 'day');

/** The writer's planned metrics: tracked, with days of the week. */
export const plannedMetrics = (metrics: readonly LifeMetric[]): LifeMetric[] =>
  metrics.filter((metric) => !metric.archived && metric.plannedDays.length > 0 && canBePlanned(metric));

/** Every day of a period (`YYYY-MM-DD`), in order. */
function daysOf(frequency: LifeMetric['frequency'], period: string): string[] {
  const { first, last } = periodBounds(frequency, period);
  const days: string[] = [];
  for (let time = Date.parse(`${first}T00:00:00Z`); time <= Date.parse(`${last}T00:00:00Z`); time += DAY_MS) days.push(new Date(time).toISOString().slice(0, 10));
  return days;
}

/** How many days of a period the plan asks for: its days of the week, within the metric's dates. */
export function plannedDaysIn(metric: Pick<LifeMetric, 'frequency' | 'plannedDays'>, period: string, range: LifeRange): number {
  return daysOf(metric.frequency, period)
    .filter((day) => metric.plannedDays.includes(isoWeekdayOf(day)) && periodInRange('day', day, range)).length;
}

/** A day of the current week for a daily yes or no: planned or not, and checked off, answered or still to come. */
export interface PlanDay {
  readonly day: string;
  readonly planned: boolean;
  /** Yes, no or nothing recorded (`null`, or not applicable). */
  readonly done: boolean | null;
  /** The day is today or later: nothing is asked of it yet. */
  readonly upcoming: boolean;
}

/** The days of `today`'s week, in the writer's order, for a daily yes or no. */
export function planWeek(metric: Pick<LifeMetric, 'id' | 'plannedDays'>, values: ReadonlyMap<string, LifeValue>, range: LifeRange, today: string): PlanDay[] {
  const start = periodOfDay('week', today);
  return Array.from({ length: 7 }, (_, index) => {
    const day = shiftPeriod('day', start, index);
    const value = values.get(lifeCellKey(metric.id, day));
    const recorded = value && !value.notApplicable && value.value !== null ? value.value === 1 : null;
    return {
      day,
      planned: metric.plannedDays.includes(isoWeekdayOf(day)) && periodInRange('day', day, range),
      done: recorded,
      upcoming: day >= today,
    };
  });
}

/** A period of a count of days: how many days the plan asked for, and how many were recorded (null for none yet). */
export interface PlanPeriod {
  readonly period: string;
  readonly planned: number;
  readonly done: number | null;
}

/** The last `PLAN_PERIODS_SHOWN` periods of a count of days, the current one last, within the metric's dates. */
export function planPeriods(metric: Pick<LifeMetric, 'id' | 'frequency' | 'plannedDays'>, values: ReadonlyMap<string, LifeValue>, range: LifeRange, today: string): PlanPeriod[] {
  const current = periodOfDay(metric.frequency, today);
  return periodsFrom(metric.frequency, shiftPeriod(metric.frequency, current, 1 - PLAN_PERIODS_SHOWN), current)
    .filter((period) => periodInRange(metric.frequency, period, range))
    .map((period) => {
      const value = values.get(lifeCellKey(metric.id, period));
      return { period, planned: plannedDaysIn(metric, period, range), done: value && !value.notApplicable ? value.value : null };
    });
}
