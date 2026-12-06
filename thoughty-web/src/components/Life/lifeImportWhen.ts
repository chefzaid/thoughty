import type { LifeMetric } from '../../services/api';
import { excelDay } from '../../utils/xlsxReader';
import type { Language } from '../../utils/translations';
import { weekStartOf, type WeekStart } from '../../utils/writersCalendar';
import { dayPeriod, daysInMonth, monthPeriod, quarterPeriod, yearPeriod } from './lifePeriods';
import { FIRST_LIFE_YEAR, LAST_LIFE_YEAR } from './lifeValues';

/** When a spreadsheet's cell says a value is for: a day, a month, a quarter or a year. */
export type ImportWhen =
  | { readonly precision: 'day'; readonly year: number; readonly month: number; readonly day: number }
  | { readonly precision: 'month'; readonly year: number; readonly month: number }
  | { readonly precision: 'quarter'; readonly year: number; readonly quarter: number }
  | { readonly precision: 'year'; readonly year: number };

const LANGUAGES: readonly Language[] = ['en', 'fr', 'es'];
/** Text compared as typed: trimmed, in lower case, without accents or a closing full stop. */
const plain = (text: string) => text.trim().toLowerCase().normalize('NFD').replaceAll(/\p{Diacritic}/gu, '').replace(/\.$/, '');

/** Every way a month is written in English, French and Spanish (long and short), with its number from 1. */
const MONTH_NAMES: ReadonlyMap<string, number> = new Map(LANGUAGES.flatMap((language) => (['long', 'short'] as const).flatMap((style) =>
  Array.from({ length: 12 }, (_, index) => [plain(new Intl.DateTimeFormat(language, { month: style, timeZone: 'UTC' }).format(Date.UTC(2026, index, 15))), index + 1] as const))));

/** A month's number (1 to 12) from its name in English, French or Spanish, long or short, or from its number. */
export function monthOf(text: string): number | null {
  const typed = plain(text);
  if (/^\d{1,2}$/.test(typed)) {
    const number = Number(typed);
    return number >= 1 && number <= 12 ? number : null;
  }
  return MONTH_NAMES.get(typed) ?? (typed.length >= 3 ? MONTH_NAMES.get(typed.slice(0, 3)) ?? null : null);
}

const inYears = (year: number) => year >= FIRST_LIFE_YEAR && year <= LAST_LIFE_YEAR;

function dayOf(year: number, month: number, day: number): ImportWhen | null {
  if (!inYears(year) || month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) return null;
  return { precision: 'day', year, month, day };
}

/**
 * When a cell's text says, as people write it in a spreadsheet: `2026`, `2026-03` or `2026/03`, `2026-03-05`, `2026-Q1`
 * or `Q1 2026`, `March 2026` (in English, French or Spanish), `03/2026`, a day as `05/03/2026` (day first in French and
 * Spanish, month first in English) or `05.03.2026`, a date and time (its day), or Excel's day number. Null for anything
 * else, or a year outside 1900 to 2100.
 */
export function readWhen(text: string, language: Language, date1904 = false): ImportWhen | null {
  const typed = text.trim();
  let match: RegExpExecArray | null;
  if ((match = /^(\d{4})$/.exec(typed))) return inYears(Number(match[1])) ? { precision: 'year', year: Number(match[1]) } : null;
  if ((match = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[T ].*)?$/.exec(typed))) return dayOf(Number(match[1]), Number(match[2]), Number(match[3]));
  if ((match = /^(\d{4})[-/.](\d{1,2})$/.exec(typed)) || (match = /^(\d{1,2})[-/.](\d{4})$/.exec(typed))) {
    const [year, month] = (match[1] ?? '').length === 4 ? [Number(match[1]), Number(match[2])] : [Number(match[2]), Number(match[1])];
    return inYears(year) && month >= 1 && month <= 12 ? { precision: 'month', year, month } : null;
  }
  if ((match = /^(\d{4})\s*-?\s*[QqTt]([1-4])$/.exec(typed)) || (match = /^[QqTt]([1-4])\s*[-/ ]?\s*(\d{4})$/.exec(typed))) {
    const [year, quarter] = (match[1] ?? '').length === 4 ? [Number(match[1]), Number(match[2])] : [Number(match[2]), Number(match[1])];
    return inYears(year) ? { precision: 'quarter', year, quarter } : null;
  }
  if ((match = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(typed))) {
    const [first, second, year] = [Number(match[1]), Number(match[2]), Number(match[3])];
    // A day with dots is always day first; with slashes, as the reader's language writes it
    const monthFirst = language === 'en' && !typed.includes('.');
    return monthFirst ? dayOf(year, first, second) : dayOf(year, second, first);
  }
  if ((match = /^(\p{L}+\.?)\s*-?\s*(?:de\s+)?(\d{4})$/u.exec(typed))) {
    const month = monthOf(match[1] ?? '');
    return month !== null && inYears(Number(match[2])) ? { precision: 'month', year: Number(match[2]), month } : null;
  }
  if (/^\d+(\.\d+)?$/.test(typed)) {
    const day = excelDay(Number(typed), date1904);
    return day ? dayOf(Number(day.slice(0, 4)), Number(day.slice(5, 7)), Number(day.slice(8, 10))) : null;
  }
  return null;
}

/** How fine each frequency is, and each precision a cell can say: a period needs a date at least as fine as itself. */
const FINENESS: Record<LifeMetric['frequency'] | ImportWhen['precision'], number> = { day: 0, week: 0, month: 1, quarter: 2, year: 3 };

/**
 * The period of a metric a date falls in, named as the API names it: the day, the writer's week holding it, its month,
 * quarter or year. Null when the date is coarser than the metric's frequency (a month for a daily metric).
 */
export function periodOfWhen(frequency: LifeMetric['frequency'], when: ImportWhen, weekStart: WeekStart): string | null {
  if (FINENESS[when.precision] > FINENESS[frequency]) return null;
  const month = when.precision === 'quarter' ? (when.quarter - 1) * 3 + 1 : 'month' in when ? when.month : 1;
  switch (frequency) {
    case 'day':
      return when.precision === 'day' ? dayPeriod(when.year, when.month, when.day) : null;
    case 'week':
      return when.precision === 'day' ? weekStartOf(dayPeriod(when.year, when.month, when.day), weekStart) : null;
    case 'month':
      return monthPeriod(when.year, month);
    case 'quarter':
      return quarterPeriod(when.year, Math.floor((month - 1) / 3) + 1);
    default:
      return yearPeriod(when.year);
  }
}
