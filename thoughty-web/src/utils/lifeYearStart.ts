/**
 * The writer's first month of the year for Life tracking (Profile › Appearance, ADR 0029 › Settings): 1 (January, the
 * default) through 12 (December), saved as `lifeYearStartMonth`. Monthly grids, metric heatmaps and log year × month
 * matrices order their twelve columns from this month and group each 12-month personal/fiscal year accordingly.
 */

export const DEFAULT_LIFE_YEAR_START_MONTH = 1;
export const LIFE_YEAR_START_MONTHS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const;

let current: number = DEFAULT_LIFE_YEAR_START_MONTH;

/** Parses a raw setting into 1..12, falling back to January (1). */
export function parseLifeYearStartMonth(raw: string | number | null | undefined): number {
  const num = typeof raw === 'number' ? raw : Number(raw);
  return Number.isInteger(num) && num >= 1 && num <= 12 ? num : DEFAULT_LIFE_YEAR_START_MONTH;
}

/** Keeps the writer's chosen first month of the year in use (1..12). */
export function setLifeYearStartMonth(raw: string | number | null | undefined): void {
  current = parseLifeYearStartMonth(raw);
}

/** The writer's chosen first month of the year (1 for January .. 12 for December). */
export const lifeYearStartMonth = (): number => current;

/** The 12 calendar month numbers (1..12) in display order starting from `startMonth`. */
export function lifeMonthOrder(startMonth = current): number[] {
  const first = parseLifeYearStartMonth(startMonth);
  return Array.from({ length: 12 }, (_, index) => ((first - 1 + index) % 12) + 1);
}

/** Row label for a 12-month year starting at `rowYear`: `"2026"` for January start, `"2025–2026"` otherwise. */
export function lifeYearRowLabel(rowYear: number, startMonth = current): string {
  return parseLifeYearStartMonth(startMonth) === 1 ? String(rowYear) : `${rowYear}–${rowYear + 1}`;
}

/** Actual calendar year for a given `month` (1..12) inside the personal/fiscal year row starting in `rowYear`. */
export function lifeCalendarYearForRowMonth(rowYear: number, month: number, startMonth = current): number {
  const first = parseLifeYearStartMonth(startMonth);
  return month < first ? rowYear + 1 : rowYear;
}

/** Personal/fiscal year row (`rowYear`) that owns calendar `(year, month)` (1..12). */
export function lifeRowYearForMonth(year: number, month: number, startMonth = current): number {
  const first = parseLifeYearStartMonth(startMonth);
  return month < first ? year - 1 : year;
}
