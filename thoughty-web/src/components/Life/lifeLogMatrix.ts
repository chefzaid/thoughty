import type { LifeLogItem } from '../../services/api';
import { isLogged, valueOf } from './lifeLogs';

/** What the matrix counts: the items, or the sum of a number or an amount field. */
export type LifeLogMeasure = { readonly kind: 'count' } | { readonly kind: 'sum'; readonly fieldId: number };

export interface LifeLogMatrixRow {
  readonly year: number;
  /** January to December. */
  readonly months: readonly number[];
  readonly total: number;
}

export interface LifeLogMatrix {
  /** The years from the first item's to the last's (or this year), the latest first, each with its months. */
  readonly rows: readonly LifeLogMatrixRow[];
  /** Each month's total over every year, January to December. */
  readonly monthTotals: readonly number[];
  readonly total: number;
  /** Each month's average per year, January to December, and the average year. */
  readonly monthAverages: readonly number[];
  readonly yearAverage: number;
}

/**
 * The year × month matrix of a log (ADR 0029 › Logs): the items that happened (done or under way) by the month they
 * began, counted or summed by a field, with each year's and each month's totals and averages per year. Wishes, plans
 * and items given up, and items without a day, are not in it.
 */
export function logMatrix(items: readonly LifeLogItem[], measure: LifeLogMeasure, currentYear: number): LifeLogMatrix | null {
  const placed = items.flatMap((item) => {
    if (!isLogged(item) || !item.occurredOn) return [];
    const amount = measure.kind === 'count' ? 1 : valueOf(item, measure.fieldId)?.value ?? null;
    if (amount === null) return [];
    return [{ year: Number(item.occurredOn.slice(0, 4)), month: Number(item.occurredOn.slice(5, 7)) - 1, amount }];
  });
  if (placed.length === 0) return null;
  const first = Math.min(...placed.map((entry) => entry.year));
  const last = Math.max(currentYear, ...placed.map((entry) => entry.year));
  const rows = Array.from({ length: last - first + 1 }, (_, index) => {
    const year = last - index;
    const months = Array.from({ length: 12 }, (_, month) => round(placed.filter((entry) => entry.year === year && entry.month === month).reduce((sum, entry) => sum + entry.amount, 0)));
    return { year, months, total: round(months.reduce((sum, value) => sum + value, 0)) };
  });
  const monthTotals = Array.from({ length: 12 }, (_, month) => round(rows.reduce((sum, row) => sum + (row.months[month] ?? 0), 0)));
  const total = round(rows.reduce((sum, row) => sum + row.total, 0));
  return {
    rows,
    monthTotals,
    total,
    monthAverages: monthTotals.map((value) => round(value / rows.length)),
    yearAverage: round(total / rows.length),
  };
}

/** Sums of amounts keep two decimals at most, so a float's leftovers never show. */
const round = (value: number) => Math.round(value * 100) / 100;
