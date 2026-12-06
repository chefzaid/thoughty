/**
 * The writer's calendar (ADR 0030): the time zone their day is read in and the day their weeks start on. Each is what
 * the writer chose in Profile, else what their browser last reported, else Europe/Paris and Monday.
 */

/** The days a week may start on: Monday (ISO, most of the world), Sunday (the Americas, much of Asia), Saturday (much of the Middle East). */
export const WEEK_STARTS = ['monday', 'saturday', 'sunday'] as const;
export type WeekStart = (typeof WEEK_STARTS)[number];

/** The zone and week start used when neither the writer nor their browser gave one. */
export const DEFAULT_TIME_ZONE = 'Europe/Paris';
export const DEFAULT_WEEK_START: WeekStart = 'monday';

/** ISO day numbers (Monday 1 to Sunday 7), as PostgreSQL's `ISODOW` and `Intl.Locale` week info count them. */
export const ISO_DAY_OF: Readonly<Record<WeekStart, number>> = { monday: 1, saturday: 6, sunday: 7 };

export const isWeekStart = (value: unknown): value is WeekStart => WEEK_STARTS.includes(value as WeekStart);

/** The writer's zone and week start, as everything that reads the writer's day or weeks uses them. */
export interface WritersCalendar {
  timeZone: string;
  weekStart: WeekStart;
}

/** What is stored for the writer: their own choice (null to follow the device) and what the device reported. */
export interface StoredCalendar {
  timeZone: string | null;
  weekStart: string | null;
  deviceTimeZone: string | null;
  deviceWeekStart: string | null;
}

/** The writer's choice, else the device's, else the defaults. */
export function effectiveCalendar(stored: StoredCalendar): WritersCalendar {
  const weekStart = [stored.weekStart, stored.deviceWeekStart].find(isWeekStart) ?? DEFAULT_WEEK_START;
  return { timeZone: stored.timeZone ?? stored.deviceTimeZone ?? DEFAULT_TIME_ZONE, weekStart };
}

const DAY_MS = 86_400_000;
const isoDay = (date: Date) => date.toISOString().slice(0, 10);

/** The ISO day number (Monday 1 to Sunday 7) of a `YYYY-MM-DD` day. */
export const isoDayOf = (day: string): number => new Date(`${day}T00:00:00Z`).getUTCDay() || 7;

/** The day `days` after `day` (before it when negative), as `YYYY-MM-DD`. */
export const addDays = (day: string, days: number): string => isoDay(new Date(Date.parse(`${day}T00:00:00Z`) + days * DAY_MS));

/** The first day of the week holding `day`, for weeks starting on `weekStart`. */
export function weekStartOf(day: string, weekStart: WeekStart): string {
  return addDays(day, -((isoDayOf(day) - ISO_DAY_OF[weekStart] + 7) % 7));
}

/**
 * The week of `weekStart` that a week starting on `day` (under any week start) becomes: the one holding its fourth day,
 * the day it shares most with (ISO's Thursday rule). Moving a week this way and back gives the same week again.
 */
export const weekOfFourthDay = (day: string, weekStart: WeekStart): string => weekStartOf(addDays(day, 3), weekStart);

/**
 * SQL for the first day (`date`) of the week holding the date expression `day`, for weeks starting on the ISO day number
 * in the SQL expression `isoStart` (a bound parameter or a literal).
 */
export const weekStartSql = (day: string, isoStart: string): string =>
  `((${day})::date - ((EXTRACT(ISODOW FROM (${day})::date)::int - (${isoStart})::int + 7) % 7))`;
