import { describe, expect, it } from 'vitest';

import type { LifeEra } from '../../services/api';
import { periodShare, sameState, shareInState, statePeriods, stateSpansOf, statesOf, type LifeStateSpan } from './lifeStateSpans';

const span = (start: string, end: string | null, state = 'In a relationship', id = 1): LifeStateSpan => ({ id, name: `Era ${id}`, state, areaId: 3, start, end, color: null });

describe('state spans', () => {
  it('reads the eras that name a state, and the states once each', () => {
    const eras = [
      { id: 1, name: 'University', startDate: '2010-09-01', endDate: '2014-06-30', color: null, emoji: null, note: null, areaId: null, state: null },
      { id: 2, name: 'With Sam', startDate: '2018-05-01', endDate: null, color: '#2A9D8F', emoji: null, note: null, areaId: 3, state: 'In a relationship' },
      { id: 3, name: 'With Lee', startDate: '2021-01-01', endDate: null, color: null, emoji: null, note: null, areaId: 3, state: 'in a relationship ' },
    ] as LifeEra[];
    const spans = stateSpansOf(eras);
    expect(spans).toEqual([
      { id: 2, name: 'With Sam', state: 'In a relationship', areaId: 3, start: '2018-05-01', end: null, color: '#2A9D8F' },
      expect.objectContaining({ id: 3, state: 'in a relationship ' }),
    ]);
    expect(statesOf(spans)).toEqual(['In a relationship']);
    expect(sameState(' EMPLOYED', 'employed')).toBe(true);
  });

  it('measures the share of the days spent in a state, overlaps counted once, up to the writer’s day', () => {
    const spans = [span('2024-01-01', '2024-01-10'), span('2024-01-05', '2024-01-15', 'In a relationship', 2), span('2024-01-20', '2024-01-31', 'Employed', 3)];
    expect(shareInState(spans, 'in a relationship', '2024-01-01', '2024-01-31', '2026-12-06')).toBeCloseTo(15 / 31);
    expect(shareInState(spans, 'Employed', '2024-01-01', '2024-01-31', '2026-12-06')).toBeCloseTo(12 / 31);
    expect(shareInState(spans, 'Single', '2024-01-01', '2024-01-31', '2026-12-06')).toBe(0);
    // The current period as far as it has gone, an ongoing span up to today, and nothing before a period begins
    expect(shareInState([span('2026-12-01', null)], 'In a relationship', '2026-12-01', '2026-12-31', '2026-12-06')).toBe(1);
    expect(shareInState([span('2026-12-04', null)], 'In a relationship', '2026-12-01', '2026-12-31', '2026-12-06')).toBe(0.5);
    expect(shareInState(spans, 'Employed', '2027-01-01', '2027-01-31', '2026-12-06')).toBeNull();
    expect(periodShare([span('2024-01-01', '2024-06-30')], 'In a relationship', 'year', '2024', '2026-12-06')).toBeCloseTo(182 / 366);
  });

  it('lists the periods a state touches, up to the current one', () => {
    const spans = [span('2023-11-15', '2024-02-02'), span('2026-11-20', null, 'In a relationship', 2), span('2020-01-01', '2020-01-02', 'Employed', 3)];
    expect(statePeriods(spans, 'In a relationship', 'month', '2026-12').sort()).toEqual(['2023-11', '2023-12', '2024-01', '2024-02', '2026-11', '2026-12']);
    expect(statePeriods(spans, 'In a relationship', 'year', '2026').sort()).toEqual(['2023', '2024', '2026']);
    expect(statePeriods([span('2027-01-01', null)], 'In a relationship', 'year', '2026')).toEqual([]);
  });
});
