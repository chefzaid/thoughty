import { weekStartOf, writersWeekStart, type WeekStart } from '../../utils/writersCalendar';

/**
 * Periods as the API names them (ADR 0029 › Periods): a day `YYYY-MM-DD`, a week by the day it starts on
 * (`YYYY-MM-DD`), a month `YYYY-MM`, a quarter `YYYY-Qn` and a year `YYYY`. Weeks start on the writer's week start
 * (ADR 0030; Monday unless they or their browser say otherwise) and are numbered as ISO numbers them: week 1 is the one
 * holding 4 January (its fourth day is the year's first such day), so a year has 52 or 53 of them.
 */

const pad = (value: number) => String(value).padStart(2, '0');
const DAY_MS = 86_400_000;

/** A date as `YYYY-MM-DD`, read in UTC. */
const isoDate = (date: Date) => date.toISOString().slice(0, 10);

export const dayPeriod = (year: number, month: number, day: number): string => `${year}-${pad(month)}-${pad(day)}`;
/** A month's period (`YYYY-MM`, `month` from 1) and a year's (`YYYY`). */
export const monthPeriod = (year: number, month: number): string => `${year}-${pad(month)}`;
export const quarterPeriod = (year: number, quarter: number): string => `${year}-Q${quarter}`;
export const yearPeriod = (year: number): string => String(year);

/** The year of a period's name (for a week, the year its first day falls in). */
export const periodYear = (period: string): number => Number(period.slice(0, 4));

/** How many days a month has (`month` from 1). */
export const daysInMonth = (year: number, month: number): number => new Date(Date.UTC(year, month, 0)).getUTCDate();

/** The first day of week 1 of `year`: the week holding 4 January. */
const firstWeekStart = (year: number, weekStart: WeekStart): Date => new Date(`${weekStartOf(`${year}-01-04`, weekStart)}T00:00:00Z`);

/** How many weeks a year has: 52 or 53, as many as weeks from its week 1 to the next year's. */
export function weeksInYear(year: number, weekStart: WeekStart = writersWeekStart()): number {
  return Math.round((firstWeekStart(year + 1, weekStart).getTime() - firstWeekStart(year, weekStart).getTime()) / (7 * DAY_MS));
}

/** The period of week `week` of `year`: the day it starts on. */
export function weekPeriod(year: number, week: number, weekStart: WeekStart = writersWeekStart()): string {
  return isoDate(new Date(firstWeekStart(year, weekStart).getTime() + (week - 1) * 7 * DAY_MS));
}

/** The month `by` months after the given one (before it for a negative `by`), `month` from 1. */
export function shiftMonth(year: number, month: number, by: number): { year: number; month: number } {
  const index = year * 12 + month - 1 + by;
  return { year: Math.floor(index / 12), month: (index % 12) + 1 };
}
