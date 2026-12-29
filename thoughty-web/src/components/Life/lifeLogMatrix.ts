import type { LifeLogItem } from '../../services/api';
import {
  lifeCalendarYearForRowMonth,
  lifeMonthOrder,
  lifeRowYearForMonth,
  lifeYearRowLabel,
  lifeYearStartMonth,
} from '../../utils/lifeYearStart';
import { isLogged, valueOf } from './lifeLogs';

/** What the matrix counts: the items, or the sum of a number or an amount field. */
export type LifeLogMeasure = { readonly kind: 'count' } | { readonly kind: 'sum'; readonly fieldId: number };

export interface LifeLogMatrixRow {
  readonly year: number;
  readonly label: string;
  /** Twelve months in the writer's chosen year order. */
  readonly months: readonly number[];
  readonly total: number;
}

export interface LifeLogMatrix {
  /** Calendar month numbers (1..12) in display order, starting from `lifeYearStartMonth`. */
  readonly monthOrder: readonly number[];
  /** The years from the first item's to the last's (or this year), the latest first, each with its months. */
  readonly rows: readonly LifeLogMatrixRow[];
  /** Each month's total over every year, in `monthOrder`. */
  readonly monthTotals: readonly number[];
  readonly total: number;
  /** Each month's average per year, in `monthOrder`, and the average year. */
  readonly monthAverages: readonly number[];
  readonly yearAverage: number;
}

/**
 * The year × month matrix of a log (ADR 0029 › Logs): the items that happened (done or under way) by the month they
 * began, counted or summed by a field, with each year's and each month's totals and averages per year. Respects the
 * writer's chosen first month of the year (`lifeYearStartMonth`). Wishes, plans and items given up, and items without
 * a day, are not in it.
 */
export function logMatrix(
  items: readonly LifeLogItem[],
  measure: LifeLogMeasure,
  currentYear: number,
  startMonth = lifeYearStartMonth(),
): LifeLogMatrix | null {
  const monthOrder = lifeMonthOrder(startMonth);
  const placed = items.flatMap((item) => {
    if (!isLogged(item) || !item.occurredOn) return [];
    const amount = measure.kind === 'count' ? 1 : valueOf(item, measure.fieldId)?.value ?? null;
    if (amount === null) return [];
    const year = Number(item.occurredOn.slice(0, 4));
    const month = Number(item.occurredOn.slice(5, 7));
    return [{ year, month, rowYear: lifeRowYearForMonth(year, month, startMonth), amount }];
  });
  if (placed.length === 0) return null;
  const first = Math.min(...placed.map((entry) => entry.rowYear));
  const last = Math.max(currentYear, ...placed.map((entry) => entry.rowYear));
  const rows = Array.from({ length: last - first + 1 }, (_, index) => {
    const rowYear = last - index;
    const months = monthOrder.map((month) => {
      const calendarYear = lifeCalendarYearForRowMonth(rowYear, month, startMonth);
      return round(placed.filter((entry) => entry.year === calendarYear && entry.month === month).reduce((sum, entry) => sum + entry.amount, 0));
    });
    return { year: rowYear, label: lifeYearRowLabel(rowYear, startMonth), months, total: round(months.reduce((sum, value) => sum + value, 0)) };
  });
  const monthTotals = monthOrder.map((_, index) => round(rows.reduce((sum, row) => sum + (row.months[index] ?? 0), 0)));
  const total = round(rows.reduce((sum, row) => sum + row.total, 0));
  return {
    monthOrder,
    rows,
    monthTotals,
    total,
    monthAverages: monthTotals.map((value) => round(value / rows.length)),
    yearAverage: round(total / rows.length),
  };
}

/** Sums of amounts keep two decimals at most, so a float's leftovers never show. */
const round = (value: number) => Math.round(value * 100) / 100;
