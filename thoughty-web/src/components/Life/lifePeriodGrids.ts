import type { LifeMetric } from '../../services/api';
import type { TranslationFunction } from '../../types';
import {
  lifeCalendarYearForRowMonth,
  lifeMonthOrder,
  lifeYearRowLabel,
  lifeYearStartMonth,
} from '../../utils/lifeYearStart';
import type { Language } from '../../utils/translations';
import type { GridCell, GridColumn, GridRow } from './LifeValueGrid';
import { monthPeriod, quarterPeriod, weekPeriod, weeksInYear } from './lifePeriods';

/** The most weeks a year has. */
const MOST_WEEKS = 53;

type CellOf = (metric: LifeMetric, period: string, label: string) => GridCell;

/** A grid of one metric with a row per year: its columns, and for each year the cell of each column, if the year has it. */
function yearRows(
  years: readonly number[],
  columns: readonly GridColumn[],
  cell: (year: number, column: number) => GridCell | null,
  headerOf: (year: number) => string = String,
): GridRow[] {
  return years.map((year) => ({ key: String(year), header: headerOf(year), cells: columns.map((_, index) => cell(year, index)) }));
}

/**
 * The grid of a weekly, monthly or quarterly metric: a row per year, and a column per week (1 to 53, from the writer's
 * week start; week 53 only in the years that have one), per month (starting from the writer's chosen first month of
 * the year), or per quarter. Each cell is read out with the metric and its period in full (Happiness, March 2026;
 * Sleep, week 10 of 2026, from 2 March 2026).
 */
export function periodGrid(metric: LifeMetric, years: readonly number[], language: Language, cellOf: CellOf, t: TranslationFunction): { columns: GridColumn[]; rows: GridRow[] } {
  if (metric.frequency === 'week') {
    const dateFormat = new Intl.DateTimeFormat(language, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
    const columns = Array.from({ length: MOST_WEEKS }, (_, index) => ({
      key: String(index + 1),
      label: t('lifeWeekShort', { week: index + 1 }),
      fullLabel: t('lifeWeekFull', { week: index + 1 }),
    }));
    return {
      columns,
      rows: yearRows(years, columns, (year, index) => {
        if (index + 1 > weeksInYear(year)) return null;
        const period = weekPeriod(year, index + 1);
        const date = dateFormat.format(new Date(`${period}T00:00:00Z`));
        return cellOf(metric, period, t('lifeWeekCell', { week: index + 1, year, date }));
      }),
    };
  }
  if (metric.frequency === 'quarter') {
    const columns = [1, 2, 3, 4].map((quarter) => ({
      key: String(quarter),
      label: t('lifeQuarterShort', { quarter }),
      fullLabel: t('lifeQuarterFull', { quarter }),
    }));
    return { columns, rows: yearRows(years, columns, (year, index) => cellOf(metric, quarterPeriod(year, index + 1), `${columns[index]?.fullLabel} ${year}`)) };
  }
  const startMonth = lifeYearStartMonth();
  const months = lifeMonthOrder(startMonth);
  const monthName = (month: number, style: 'short' | 'long') =>
    new Intl.DateTimeFormat(language, { month: style, timeZone: 'UTC' }).format(new Date(Date.UTC(2000, month - 1, 1)));
  const columns = months.map((month) => ({ key: String(month), label: monthName(month, 'short'), fullLabel: monthName(month, 'long') }));
  return {
    columns,
    rows: yearRows(
      years,
      columns,
      (rowYear, index) => {
        const month = months[index]!;
        const calendarYear = lifeCalendarYearForRowMonth(rowYear, month, startMonth);
        return cellOf(metric, monthPeriod(calendarYear, month), `${columns[index]?.fullLabel} ${calendarYear}`);
      },
      (rowYear) => lifeYearRowLabel(rowYear, startMonth),
    ),
  };
}
