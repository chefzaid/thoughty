import type { LifeMetric, LifeValue } from '../../services/api';
import { periodInRange, type LifeRange } from './lifeDates';
import { periodOfDay, shiftPeriod } from './lifeSequence';
import { lifeCellKey } from './lifeValues';

/**
 * Habits (ADR 0029 › Goals, targets and habits): daily or weekly yes or no metrics, checked off for the current day or
 * week, with a streak in the gentle style of the writing streak. A streak counts the periods in a row checked off up to
 * now; the period still open never breaks it, a period that does not apply is skipped, and a streak that ended is never
 * counted or mentioned.
 */

/** Periods in a row before a habit shows its streak; a single one is not a run yet, as for the writing streak. */
export const MIN_HABIT_STREAK = 2;
/** How many periods, the current one last, a habit shows as marks. */
export const RECENT_HABIT_PERIODS = 7;
/** How far back a streak is counted, at most: ten years of days. */
const STREAK_LIMIT = 3660;

/** How a period of a habit went: checked off, answered no or left empty, not applicable, or outside its dates. */
export type HabitMark = 'done' | 'notDone' | 'skipped' | 'outside';

type Values = ReadonlyMap<string, LifeValue>;

/** How a period of the habit went. */
export function habitMark(metric: Pick<LifeMetric, 'id' | 'frequency'>, period: string, values: Values, range: LifeRange): HabitMark {
  if (!periodInRange(metric.frequency, period, range)) return 'outside';
  const value = values.get(lifeCellKey(metric.id, period));
  if (value?.notApplicable) return 'skipped';
  return value?.value === 1 ? 'done' : 'notDone';
}

/**
 * The periods in a row checked off, up to the current period (`today`'s) or, while it is still open and not checked
 * off, up to the one before. Not applicable is passed over; anything else ends the count.
 */
export function habitStreak(metric: Pick<LifeMetric, 'id' | 'frequency'>, values: Values, range: LifeRange, today: string): number {
  let period = periodOfDay(metric.frequency, today);
  if (habitMark(metric, period, values, range) !== 'done') period = shiftPeriod(metric.frequency, period, -1);
  let streak = 0;
  for (let step = 0; step < STREAK_LIMIT; step += 1) {
    const mark = habitMark(metric, period, values, range);
    if (mark === 'done') streak += 1;
    else if (mark !== 'skipped') break;
    period = shiftPeriod(metric.frequency, period, -1);
  }
  return streak;
}

/** The last `RECENT_HABIT_PERIODS` periods, the current one last, each with how it went. */
export function recentHabitMarks(metric: Pick<LifeMetric, 'id' | 'frequency'>, values: Values, range: LifeRange, today: string): { period: string; mark: HabitMark }[] {
  const current = periodOfDay(metric.frequency, today);
  return Array.from({ length: RECENT_HABIT_PERIODS }, (_, index) => {
    const period = shiftPeriod(metric.frequency, current, index - RECENT_HABIT_PERIODS + 1);
    return { period, mark: habitMark(metric, period, values, range) };
  });
}

/** The writer's habits: their tracked daily or weekly yes or no metrics marked as habits, in the order given. */
export const habitsOf = (metrics: readonly LifeMetric[]): LifeMetric[] =>
  metrics.filter((metric) => metric.habit && !metric.archived && metric.type === 'boolean' && (metric.frequency === 'day' || metric.frequency === 'week'));
