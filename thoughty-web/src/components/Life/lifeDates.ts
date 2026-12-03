import type { LifeArea, LifeMetric } from '../../services/api';
import type { TranslationFunction } from '../../types';
import type { Language } from '../../utils/translations';
import { daysInMonth } from './lifePeriods';

/** The days a metric is tracked between, once its area's dates are taken in: null for no start or no end. */
export interface LifeRange {
  readonly start: string | null;
  readonly end: string | null;
}

type Dated = Pick<LifeArea, 'startsOn' | 'endsOn'>;

/** The later of two starts and the earlier of two ends: a metric is tracked only while its area is too. */
export function rangeOf(area: Dated | null, metric: Dated): LifeRange {
  const later = (left: string | null | undefined, right: string | null | undefined) => ([left, right].filter(Boolean) as string[]).sort().at(-1) ?? null;
  const earlier = (left: string | null | undefined, right: string | null | undefined) => ([left, right].filter(Boolean) as string[]).sort()[0] ?? null;
  return { start: later(area?.startsOn, metric.startsOn), end: earlier(area?.endsOn, metric.endsOn) };
}

const pad = (value: number) => String(value).padStart(2, '0');

/** The first and last days of a period, as the API names it for the frequency (`YYYY-MM-DD`). */
export function periodBounds(frequency: LifeMetric['frequency'], period: string): { first: string; last: string } {
  const year = Number(period.slice(0, 4));
  const monthEnd = (month: number) => `${year}-${pad(month)}-${pad(daysInMonth(year, month))}`;
  switch (frequency) {
    case 'day':
      return { first: period, last: period };
    case 'week': {
      const sunday = new Date(`${period}T00:00:00Z`);
      sunday.setUTCDate(sunday.getUTCDate() + 6);
      return { first: period, last: sunday.toISOString().slice(0, 10) };
    }
    case 'month':
      return { first: `${period}-01`, last: monthEnd(Number(period.slice(5, 7))) };
    case 'quarter': {
      const quarter = Number(period.slice(6));
      return { first: `${year}-${pad(quarter * 3 - 2)}-01`, last: monthEnd(quarter * 3) };
    }
    default:
      return { first: `${year}-01-01`, last: `${year}-12-31` };
  }
}

/** Whether any day of the period falls within the range, so the period is tracked. */
export function periodInRange(frequency: LifeMetric['frequency'], period: string, range: LifeRange): boolean {
  const { first, last } = periodBounds(frequency, period);
  return (range.start === null || last >= range.start) && (range.end === null || first <= range.end);
}

/** Whether the period ends before `day`. */
export const periodBefore = (frequency: LifeMetric['frequency'], period: string, day: string): boolean => periodBounds(frequency, period).last < day;

/**
 * The years a metric's grid shows: those shown for the area that the range touches, or, when the range ended before
 * them, its last years (as many as are shown, at most). `from` keeps earlier years in, for the values of the metric it
 * succeeds.
 */
export function rangeYears(years: readonly number[], range: LifeRange, from: number | null = null): number[] {
  const firstYear = range.start === null ? null : Number(range.start.slice(0, 4));
  const lastYear = range.end === null ? null : Number(range.end.slice(0, 4));
  const lowest = from === null || firstYear === null ? firstYear : Math.min(from, firstYear);
  const shown = years.filter((year) => (lowest === null || year >= lowest) && (lastYear === null || year <= lastYear));
  if (shown.length > 0 || lastYear === null || years.length === 0) return shown;
  const start = Math.max(lowest ?? lastYear - years.length + 1, lastYear - years.length + 1);
  return Array.from({ length: lastYear - start + 1 }, (_, index) => start + index);
}

/** A day written in full for the reader (2 March 2026). */
export function formatLifeDay(day: string, language: Language): string {
  return new Intl.DateTimeFormat(language, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));
}

/** When an area or a metric is tracked, in words, with the life era it follows; null when it always is. */
export function datesText(dates: Dated, language: Language, t: TranslationFunction, era: string | null = null): string | null {
  const start = dates.startsOn ? formatLifeDay(dates.startsOn, language) : null;
  const end = dates.endsOn ? formatLifeDay(dates.endsOn, language) : null;
  let text: string | null = null;
  if (start && end) text = t('lifeDatesRange', { start, end });
  else if (start) text = t('lifeDatesFromOnly', { start });
  else if (end) text = t('lifeDatesUntilOnly', { end });
  return text && era ? t('lifeDatesOfEra', { dates: text, era }) : text;
}

/** The dates fields as typed: all the time, between dates (either may be left empty), or during a life era. */
export interface DatesFields {
  readonly mode: 'always' | 'dates' | 'era';
  readonly startsOn: string;
  readonly endsOn: string;
  readonly eraId: string;
}

/** The fields of an area's or a metric's dates. */
export function datesFields(item?: Dated & Pick<LifeArea, 'eraId'>): DatesFields {
  let mode: DatesFields['mode'] = 'always';
  if (item?.eraId) mode = 'era';
  else if (item?.startsOn || item?.endsOn) mode = 'dates';
  return { mode, startsOn: item?.startsOn ?? '', endsOn: item?.endsOn ?? '', eraId: item?.eraId ? String(item.eraId) : '' };
}

/** The dates as the API takes them, or the translation key of what to fix. */
export function datesDraft(fields: DatesFields): { dates: { startsOn: string | null; endsOn: string | null; eraId: number | null } } | { problem: string } {
  if (fields.mode === 'era') {
    return fields.eraId ? { dates: { startsOn: null, endsOn: null, eraId: Number(fields.eraId) } } : { problem: 'lifeDatesEraRequired' };
  }
  const startsOn = fields.mode === 'dates' ? fields.startsOn || null : null;
  const endsOn = fields.mode === 'dates' ? fields.endsOn || null : null;
  if (startsOn && endsOn && startsOn > endsOn) return { problem: 'lifeDatesInvalid' };
  return { dates: { startsOn, endsOn, eraId: null } };
}
