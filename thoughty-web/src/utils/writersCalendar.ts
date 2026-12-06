/**
 * The writer's calendar (ADR 0030): the time zone their day is read in and the day their weeks start on. Each is what
 * the writer chose in Profile, else what this browser reads, else Europe/Paris and Monday. The app keeps the one in use
 * here, set by `WritersCalendarProvider`, so `writersToday` and every week the app draws follow it.
 */

/** The days a week may start on, in the order Profile offers them. */
export const WEEK_STARTS = ['monday', 'sunday', 'saturday'] as const;
export type WeekStart = (typeof WEEK_STARTS)[number];

/** The zone and week start used when neither the writer nor their browser gives one. */
export const DEFAULT_TIME_ZONE = 'Europe/Paris';
export const DEFAULT_WEEK_START: WeekStart = 'monday';

export interface WritersCalendar {
  readonly timeZone: string;
  readonly weekStart: WeekStart;
}

/** The day number of each week start as `Date#getUTCDay` gives it (0 = Sunday). */
const DAY_NUMBER: Readonly<Record<WeekStart, number>> = { monday: 1, saturday: 6, sunday: 0 };
/** `Intl.Locale` week info numbers days from Monday (1) to Sunday (7). */
const FROM_LOCALE_DAY: Readonly<Record<number, WeekStart>> = { 1: 'monday', 6: 'saturday', 7: 'sunday' };

export const isWeekStart = (value: unknown): value is WeekStart => WEEK_STARTS.includes(value as WeekStart);

/** This browser's IANA time zone, or null when it cannot tell. */
export function deviceTimeZone(): string | null {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || null;
  } catch {
    return null;
  }
}

type WeekInfo = { firstDay?: number };
type LocaleWithWeekInfo = Intl.Locale & { getWeekInfo?: () => WeekInfo; weekInfo?: WeekInfo };

/**
 * The first day of the week of this browser's language and region (`Intl.Locale` week info: `getWeekInfo()`, or the
 * older `weekInfo`), or null when the browser cannot tell or names a day the app does not offer (Friday, in the Maldives).
 */
export function deviceWeekStart(language: string = globalThis.navigator?.language ?? ''): WeekStart | null {
  try {
    const locale = new Intl.Locale(language) as LocaleWithWeekInfo;
    const info = typeof locale.getWeekInfo === 'function' ? locale.getWeekInfo() : locale.weekInfo;
    return FROM_LOCALE_DAY[info?.firstDay ?? 0] ?? null;
  } catch {
    return null;
  }
}

type Choice = { timeZone?: string | null; weekStart?: string | null };

/** The writer's choice, else the device's (this browser's unless given), else the defaults. */
export function effectiveCalendar(choice: Choice = {}, device: Choice = { timeZone: deviceTimeZone(), weekStart: deviceWeekStart() }): WritersCalendar {
  const weekStart = [choice.weekStart, device.weekStart].find(isWeekStart) ?? DEFAULT_WEEK_START;
  return { timeZone: choice.timeZone ?? device.timeZone ?? DEFAULT_TIME_ZONE, weekStart };
}

let current: WritersCalendar = effectiveCalendar();

/** The writer's calendar in use. */
export const writersCalendar = (): WritersCalendar => current;
/** The writer's time zone in use. */
export const writersTimeZone = (): string => current.timeZone;
/** The day the writer's weeks start on. */
export const writersWeekStart = (): WeekStart => current.weekStart;

/** Keeps the calendar in use, as the provider reads it. */
export function setWritersCalendar(calendar: WritersCalendar): void {
  current = calendar;
}

const DAY_MS = 86_400_000;

/** The first day (`YYYY-MM-DD`) of the week holding `day`, for weeks starting on `weekStart`. */
export function weekStartOf(day: string, weekStart: WeekStart = writersWeekStart()): string {
  const date = new Date(`${day}T00:00:00Z`);
  const back = (date.getUTCDay() - DAY_NUMBER[weekStart] + 7) % 7;
  return new Date(date.getTime() - back * DAY_MS).toISOString().slice(0, 10);
}

/** The seven days of the week in the writer's order, as `Date#getUTCDay` numbers them (0 = Sunday). */
export function weekdaysFrom(weekStart: WeekStart = writersWeekStart()): number[] {
  return Array.from({ length: 7 }, (_, index) => (DAY_NUMBER[weekStart] + index) % 7);
}

/** Where a day (`Date#getUTCDay` number) falls in the writer's week: 0 for its first day, 6 for its last. */
export const weekdayIndex = (day: number, weekStart: WeekStart = writersWeekStart()): number => (day - DAY_NUMBER[weekStart] + 7) % 7;

/** The positions of a Monday-first list of the seven days (as the API lists weekdays) in the writer's order. */
export const mondayFirstOrder = (weekStart: WeekStart = writersWeekStart()): number[] =>
  weekdaysFrom(weekStart).map((weekday) => (weekday + 6) % 7);
