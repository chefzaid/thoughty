/**
 * Periods as the API names them (ADR 0029 › Periods): a day `YYYY-MM-DD`, a week by the Monday it starts on
 * (`YYYY-MM-DD`), a month `YYYY-MM`, a quarter `YYYY-Qn` and a year `YYYY`. Weeks start on Monday and are numbered as
 * ISO weeks: week 1 is the one holding the year's first Thursday, so a year has 52 or 53 of them.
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

/** The year of a period's name (for a week, the year its Monday falls in). */
export const periodYear = (period: string): number => Number(period.slice(0, 4));

/** How many days a month has (`month` from 1). */
export const daysInMonth = (year: number, month: number): number => new Date(Date.UTC(year, month, 0)).getUTCDate();

/** The Monday of ISO week 1 of `year`: the week holding 4 January. */
function firstMonday(year: number): Date {
  const fourth = new Date(Date.UTC(year, 0, 4));
  return new Date(fourth.getTime() - ((fourth.getUTCDay() + 6) % 7) * DAY_MS);
}

/** How many ISO weeks a year has: 53 when it starts on a Thursday, or on a Wednesday in a leap year; 52 otherwise. */
export function isoWeeksInYear(year: number): number {
  return Math.round((firstMonday(year + 1).getTime() - firstMonday(year).getTime()) / (7 * DAY_MS));
}

/** The period of ISO week `week` of `year`: the Monday it starts on. */
export function weekPeriod(year: number, week: number): string {
  return isoDate(new Date(firstMonday(year).getTime() + (week - 1) * 7 * DAY_MS));
}

/** The month `by` months after the given one (before it for a negative `by`), `month` from 1. */
export function shiftMonth(year: number, month: number, by: number): { year: number; month: number } {
  const index = year * 12 + month - 1 + by;
  return { year: Math.floor(index / 12), month: (index % 12) + 1 };
}
