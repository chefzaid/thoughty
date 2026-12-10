import { describe, expect, it } from 'vitest';

import type { CorrelationSeries } from './lifeCorrelations';
import { seasonPeaks, seasonsOf } from './lifeSeasons';

const seriesOf = (entries: [string, number][]): CorrelationSeries => ({ key: 'metric:1', source: 'metric', name: 'Mood', areaId: 1, direction: 'higher', values: new Map(entries) });

describe('seasons', () => {
  it('averages each month of the year across the years that have it', () => {
    const seasons = seasonsOf(seriesOf([['2024-01', 2], ['2025-01', 4], ['2025-02', 3], ['2025-07', 5]]), 'month');
    expect(seasons).toHaveLength(12);
    expect(seasons.slice(0, 3)).toEqual([{ slot: 1, average: 3, years: 2 }, { slot: 2, average: 3, years: 1 }, { slot: 3, average: null, years: 0 }]);
    expect(seasons[6]).toEqual({ slot: 7, average: 5, years: 1 });
    expect(seasonPeaks(seasons)).toEqual({ high: seasons[6], low: seasons[0] });
  });

  it('averages each quarter, and finds no peak with one season or equal ones', () => {
    const seasons = seasonsOf(seriesOf([['2024-Q1', 1], ['2025-Q1', 3], ['2025-Q3', 4]]), 'quarter');
    expect(seasons.map((season) => season.average)).toEqual([2, null, 4, null]);
    expect(seasonPeaks(seasons)?.high.slot).toBe(3);
    expect(seasonPeaks(seasonsOf(seriesOf([['2025-03', 4]]), 'month'))).toBeNull();
    expect(seasonPeaks(seasonsOf(seriesOf([['2025-03', 4], ['2025-04', 4]]), 'month'))).toBeNull();
  });
});
