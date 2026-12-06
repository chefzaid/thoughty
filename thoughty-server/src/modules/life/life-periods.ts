import { BadRequestException } from '@nestjs/common';
import { apiError } from '@/common/errors';
import type { LifeMetricFrequency } from '@/database/entities';
import { ISO_DAY_OF, isoDayOf, type WeekStart, weekOfFourthDay } from '@/modules/writers-calendar/writers-calendar';

/** The years a period may fall in: a life's span, with room for plans. */
export const LIFE_FIRST_YEAR = 1900;
export const LIFE_LAST_YEAR = 2100;

const SHAPES: Record<LifeMetricFrequency, RegExp> = {
  day: /^(\d{4})-(\d{2})-(\d{2})$/,
  week: /^(\d{4})-(\d{2})-(\d{2})$/,
  month: /^(\d{4})-(\d{2})()$/,
  quarter: /^(\d{4})-Q([1-4])()$/,
  year: /^(\d{4})()()$/,
};

const invalid = () => apiError(BadRequestException, 'LIFE_PERIOD_INVALID');
const pad = (value: number) => String(value).padStart(2, '0');

/**
 * A period as the API names it to the day it starts in the writer's own calendar, as `life_metric_values.period_start`
 * keeps it (ADR 0029 › Periods):
 * - a day is itself (`2026-03-05`);
 * - a week is the day it starts on, the writer's week start (`2026-03-02`, a Monday); a week named by another week
 *   start's first day (a Sunday or a Saturday, as a page open before the week start changed may send) is the writer's
 *   week holding its fourth day, the one stored weeks moved to (ADR 0030);
 * - a month is its 1st (`2026-03` is `2026-03-01`);
 * - a quarter is its first month's 1st (`2026-Q2` is `2026-04-01`);
 * - a year is its 1 January (`2026` is `2026-01-01`).
 * A period of another shape than the metric's frequency, a day that does not exist, a week that does not start on a
 * Monday, a Saturday or a Sunday, or a year outside 1900 to 2100 is refused with `400 LIFE_PERIOD_INVALID`.
 */
export function periodStartOf(frequency: LifeMetricFrequency, period: string, weekStart: WeekStart): string {
  const match = SHAPES[frequency].exec(period);
  if (!match) throw invalid();
  const year = Number(match[1]);
  if (year < LIFE_FIRST_YEAR || year > LIFE_LAST_YEAR) throw invalid();
  if (frequency === 'year') return `${match[1]}-01-01`;
  if (frequency === 'quarter') return `${match[1]}-${pad((Number(match[2]) - 1) * 3 + 1)}-01`;
  const month = Number(match[2]);
  if (month < 1 || month > 12) throw invalid();
  if (frequency === 'month') return `${match[1]}-${match[2]}-01`;
  const day = new Date(Date.UTC(year, month - 1, Number(match[3])));
  if (day.getUTCMonth() !== month - 1 || day.getUTCDate() !== Number(match[3])) throw invalid();
  if (frequency !== 'week') return period;
  if (!Object.values(ISO_DAY_OF).includes(isoDayOf(period))) throw invalid();
  return weekOfFourthDay(period, weekStart);
}

/** The API's name of the period starting on `periodStart` (`YYYY-MM-DD`), as `periodStartOf` reads it. */
export function periodNameOf(frequency: LifeMetricFrequency, periodStart: string): string {
  switch (frequency) {
    case 'year':
      return periodStart.slice(0, 4);
    case 'quarter':
      return `${periodStart.slice(0, 4)}-Q${Math.floor((Number(periodStart.slice(5, 7)) - 1) / 3) + 1}`;
    case 'month':
      return periodStart.slice(0, 7);
    default:
      return periodStart.slice(0, 10);
  }
}
