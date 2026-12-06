import type { LifeMetric } from '../../services/api';
import { weekStartOf } from '../../utils/writersCalendar';
import { monthPeriod, periodYear, quarterPeriod, yearPeriod } from './lifePeriods';

/**
 * Periods in order, for scores and charts (ADR 0029 › Scores and charts): the period a day falls in, the one after a
 * period, and the year a period counts in. A week starts on the writer's week start and counts in the year of its
 * fourth day (ISO's Thursday rule), as the weekly grid's rows do.
 */
type Frequency = LifeMetric['frequency'];

const DAY_MS = 86_400_000;
const isoDay = (date: Date) => date.toISOString().slice(0, 10);
const dateOf = (day: string) => new Date(`${day}T00:00:00Z`);
const addDays = (day: string, days: number) => isoDay(new Date(dateOf(day).getTime() + days * DAY_MS));

/** The period of the frequency that holds `day` (`YYYY-MM-DD`). */
export function periodOfDay(frequency: Frequency, day: string): string {
  const year = Number(day.slice(0, 4));
  const month = Number(day.slice(5, 7));
  switch (frequency) {
    case 'day':
      return day;
    case 'week':
      return weekStartOf(day);
    case 'month':
      return monthPeriod(year, month);
    case 'quarter':
      return quarterPeriod(year, Math.ceil(month / 3));
    default:
      return yearPeriod(year);
  }
}

/** The period right after `period` (`by` periods after it, or before it for a negative `by`). */
export function shiftPeriod(frequency: Frequency, period: string, by = 1): string {
  const year = periodYear(period);
  switch (frequency) {
    case 'day':
      return addDays(period, by);
    case 'week':
      return addDays(period, 7 * by);
    case 'month': {
      const index = year * 12 + Number(period.slice(5, 7)) - 1 + by;
      return monthPeriod(Math.floor(index / 12), (index % 12) + 1);
    }
    case 'quarter': {
      const index = year * 4 + Number(period.slice(6)) - 1 + by;
      return quarterPeriod(Math.floor(index / 4), (index % 4) + 1);
    }
    default:
      return yearPeriod(year + by);
  }
}

/** The year a period counts in: a week's year is its fourth day's (ISO's Thursday rule), any other period's own. */
export function yearOfPeriod(frequency: Frequency, period: string): number {
  return frequency === 'week' ? periodYear(addDays(period, 3)) : periodYear(period);
}

/** The month a period counts in (`YYYY-MM`), for periods shorter than a month: a week's fourth day's month. */
export function monthOfPeriod(frequency: Frequency, period: string): string {
  return (frequency === 'week' ? addDays(period, 3) : period).slice(0, 7);
}

/** Every period from `first` to `last`, both included, in order (none when `last` comes first). */
export function periodsFrom(frequency: Frequency, first: string, last: string): string[] {
  const periods: string[] = [];
  // Period names of one frequency sort as they follow each other
  for (let period = first; period <= last; period = shiftPeriod(frequency, period)) periods.push(period);
  return periods;
}
