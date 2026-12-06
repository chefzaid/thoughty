import type { DiaryGoalType } from '@/database/entities';
import { type WeekStart, weekStartOf } from '@/modules/writers-calendar/writers-calendar';

/** What a diary wrote on one day: its entries and their words. */
export interface DayWriting {
  entries: number;
  words: number;
}

export interface DiaryGoalProgress {
  /** `day` for a words-per-day goal, `week` (from the writer's week start, ADR 0030) for an entries-per-week goal. */
  period: 'day' | 'week';
  /** First day of the current period: today, or this week's first day. */
  periodStart: string;
  /** Words written today, or entries written this week. */
  progress: number;
  met: boolean;
  /** Periods in a row that met the goal, up to the current one; a current period not met yet does not break it. */
  currentStreak: number;
  longestStreak: number;
  /** First day of every period that met the goal, oldest first. */
  metPeriods: string[];
}

const DAY_IN_MS = 24 * 60 * 60 * 1000;

function toDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function addDays(day: string, days: number): string {
  return toDay(new Date(Date.parse(`${day}T00:00:00.000Z`) + days * DAY_IN_MS));
}

/** Sums the days into their goal periods, keyed by the period's first day. */
function periodTotals(type: DiaryGoalType, days: Map<string, DayWriting>, today: string, weekStart: WeekStart): Map<string, number> {
  const totals = new Map<string, number>();
  for (const [day, writing] of days) {
    if (day > today) continue;
    const key = type === 'words_per_day' ? day : weekStartOf(day, weekStart);
    const value = type === 'words_per_day' ? writing.words : writing.entries;
    totals.set(key, (totals.get(key) ?? 0) + value);
  }
  return totals;
}

/**
 * Periods in a row in `met`, `step` days apart, that end at `periodStart`; a `periodStart` not met yet
 * does not break the run before it, so it counts back from the period before.
 */
export function currentRun(met: ReadonlySet<string>, periodStart: string, step: number): number {
  let run = 0;
  let cursor = met.has(periodStart) ? periodStart : addDays(periodStart, -step);
  while (met.has(cursor)) {
    run += 1;
    cursor = addDays(cursor, -step);
  }
  return run;
}

/** A run of periods in a row: how many, and the first and last of them. */
export interface PeriodRun {
  length: number;
  start: string;
  end: string;
}

/**
 * The longest run of periods `step` days apart in `periods` (sorted oldest first), the earliest of
 * runs that are as long; null when there are no periods.
 */
export function longestRun(periods: readonly string[], step: number): PeriodRun | null {
  let longest: PeriodRun | null = null;
  let start = '';
  let length = 0;
  let previous: string | undefined;
  for (const period of periods) {
    if (previous !== undefined && addDays(previous, step) === period) {
      length += 1;
    } else {
      start = period;
      length = 1;
    }
    if (length > (longest?.length ?? 0)) {
      longest = { length, start, end: period };
    }
    previous = period;
  }
  return longest;
}

/**
 * Measures a goal against what a diary wrote up to `today`, the writer's own day, weeks starting on the writer's
 * week start. Entries dated after it count towards later periods only, so they are left out.
 */
export function measureDiaryGoal(
  type: DiaryGoalType,
  target: number,
  days: Map<string, DayWriting>,
  today: string,
  weekStart: WeekStart,
): DiaryGoalProgress {
  const step = type === 'words_per_day' ? 1 : 7;
  const periodStart = type === 'words_per_day' ? today : weekStartOf(today, weekStart);
  const totals = periodTotals(type, days, today, weekStart);
  const metPeriods = [...totals.entries()]
    .filter(([, total]) => total >= target)
    .map(([period]) => period)
    .sort((left, right) => left.localeCompare(right));
  const met = new Set(metPeriods);
  const progress = totals.get(periodStart) ?? 0;

  return {
    period: type === 'words_per_day' ? 'day' : 'week',
    periodStart,
    progress,
    met: progress >= target,
    currentStreak: currentRun(met, periodStart, step),
    longestStreak: longestRun(metPeriods, step)?.length ?? 0,
    metPeriods,
  };
}
