import { describe, expect, it } from 'vitest';

import type { LifeLogItem } from '../../services/api';
import { logTimeline } from './lifeLogTimeline';

const item = (id: number, occurredOn: string | null, endedOn: string | null = null) => ({ id, title: `Item ${id}`, occurredOn, endedOn }) as LifeLogItem;

describe('a log’s timeline', () => {
  it('lays the items of each year on lanes, the latest year first, a trip across New Year in both', () => {
    const years = logTimeline([item(1, '2025-01-01', '2025-01-10'), item(2, '2025-01-05'), item(3, '2025-12-30', '2026-01-02'), item(4, null), item(5, '2025-02-01')]);

    expect(years.map(({ year, lanes }) => [year, lanes])).toEqual([[2026, 1], [2025, 2]]);
    const [newYear, last] = years;
    expect(newYear!.bars.map(({ item: { id }, left, continuesBefore, continuesAfter }) => [id, left, continuesBefore, continuesAfter])).toEqual([[3, 0, true, false]]);
    expect(last!.bars.map(({ item: { id }, lane, continuesAfter }) => [id, lane, continuesAfter])).toEqual([[1, 0, false], [2, 1, false], [5, 0, false], [3, 0, true]]);
    const january = last!.bars[0]!;
    expect(january.width).toBeCloseTo((10 / 365) * 100);
    expect(last!.bars[1]!.width).toBe(0.8);
    expect(last!.bars[3]!.left + last!.bars[3]!.width).toBeCloseTo(100);
  });

  it('has nothing for items without a day', () => {
    expect(logTimeline([item(1, null)])).toEqual([]);
  });
});
