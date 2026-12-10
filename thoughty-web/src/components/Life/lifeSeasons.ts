import type { CorrelationSeries } from './lifeCorrelations';

/**
 * The seasons of a series (ADR 0029 › Correlations): what changes with the time of year, as each month's (or each
 * quarter's) average across every year it has a value in. Pure functions over a correlation series.
 */

export type SeasonSpan = 'month' | 'quarter';

/** A month (1 to 12) or a quarter (1 to 4) of the year, its average across the years, and how many years it has. */
export interface Season {
  readonly slot: number;
  readonly average: number | null;
  readonly years: number;
}

/** The month or quarter of the year a period (`2025-03`, `2025-Q1`) falls in. */
const slotOf = (span: SeasonSpan, period: string): number => Number(span === 'month' ? period.slice(5, 7) : period.slice(6));

/** Each month (or quarter) of the year, in order, with the average of its values across the years that have one. */
export function seasonsOf(series: CorrelationSeries, span: SeasonSpan): Season[] {
  const sums = Array.from({ length: span === 'month' ? 12 : 4 }, () => ({ total: 0, years: 0 }));
  for (const [period, value] of series.values) {
    const sum = sums[slotOf(span, period) - 1];
    if (!sum) continue;
    sum.total += value;
    sum.years += 1;
  }
  return sums.map((sum, index) => ({ slot: index + 1, average: sum.years > 0 ? sum.total / sum.years : null, years: sum.years }));
}

/** The highest and the lowest season (the earlier of equals), when two seasons or more have a value and they differ. */
export function seasonPeaks(seasons: readonly Season[]): { high: Season; low: Season } | null {
  const present = seasons.filter((season): season is Season & { average: number } => season.average !== null);
  const first = present[0];
  if (!first || present.length < 2) return null;
  const high = present.reduce((best, season) => (season.average > best.average ? season : best), first);
  const low = present.reduce((worst, season) => (season.average < worst.average ? season : worst), first);
  return high.average > low.average ? { high, low } : null;
}
