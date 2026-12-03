import { BadRequestException } from '@nestjs/common';
import { apiError } from '@/common/errors';
import type { LifeMetricFrequency } from '@/database/entities';

/** The years a period may fall in: a life's span, with room for plans. */
export const LIFE_FIRST_YEAR = 1900;
export const LIFE_LAST_YEAR = 2100;

const MONTH = /^(\d{4})-(\d{2})$/;
const YEAR = /^(\d{4})$/;

/**
 * A period as the API names it (`2026-03` for a month, `2026` for a year) to the day it starts in the writer's own
 * calendar (`2026-03-01`, `2026-01-01`), as `life_metric_values.period_start` keeps it. A period of another shape
 * than the metric's frequency, or outside 1900 to 2100, is refused with `400 LIFE_PERIOD_INVALID`.
 */
export function periodStartOf(frequency: LifeMetricFrequency, period: string): string {
  const month = frequency === 'month' ? MONTH.exec(period) : null;
  const year = frequency === 'year' ? YEAR.exec(period) : null;
  const yearText = month?.[1] ?? year?.[1];
  const monthText = month ? month[2] : '01';
  const yearNumber = Number(yearText);
  const monthNumber = Number(monthText);
  if (!yearText || yearNumber < LIFE_FIRST_YEAR || yearNumber > LIFE_LAST_YEAR || monthNumber < 1 || monthNumber > 12) {
    throw apiError(BadRequestException, 'LIFE_PERIOD_INVALID');
  }
  return `${yearText}-${monthText}-01`;
}

/** The API's name of the period starting on `periodStart` (`YYYY-MM-DD`): `YYYY-MM` for a month, `YYYY` for a year. */
export function periodNameOf(frequency: LifeMetricFrequency, periodStart: string): string {
  return frequency === 'year' ? periodStart.slice(0, 4) : periodStart.slice(0, 7);
}
