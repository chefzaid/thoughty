import { describe, expect, it } from 'vitest';

import type { LifeArea, LifeOutlook } from '../../services/api';
import type { LifeScoreBoard } from './lifeAreaScores';
import { changedOutlooks, compareWithHope, outlookRowName, outlookRows, outlookYear, savedFields, yearScore, yearTense } from './lifeOutlook';
import { t } from './life.test-helpers';

const area = (id: number, archived = false) => ({ id, name: `Area ${id}`, archived }) as LifeArea;
const outlook = (year: number, areaId: number | null, hope: number | null, intention: string | null = null): LifeOutlook => ({
  id: year * 10 + (areaId ?? 0), year, areaId, hope, intention, updatedAt: '2026-01-02T09:00:00.000Z',
});

describe('lifeOutlook', () => {
  it('lists the life as a whole, then the areas tracked, and an archived one only with an outlook that year', () => {
    const outlooks = [outlook(2025, 3, 6)];
    expect(outlookRows([area(1), area(3, true)], outlooks, 2026).map((row) => row.areaId)).toEqual([null, 1]);
    expect(outlookRows([area(1), area(3, true)], outlooks, 2025).map((row) => row.areaId)).toEqual([null, 1, 3]);
  });

  it('writes only the rows changed, an emptied one with neither a hope nor intentions', () => {
    const outlooks = [outlook(2026, null, 7, 'Slow down'), outlook(2026, 1, 5)];
    const rows = outlookRows([area(1), area(2)], outlooks, 2026);
    expect(savedFields(outlooks[0])).toEqual({ hope: '7', intention: 'Slow down' });
    expect(savedFields(undefined)).toEqual({ hope: '', intention: '' });
    expect(changedOutlooks(rows, {
      life: { hope: '7', intention: ' Slow down ' },
      1: { hope: '', intention: '' },
      2: { hope: '8', intention: '  Ask for the team ' },
    }, outlooks, 2026)).toEqual([
      { areaId: 1, hope: null, intention: null },
      { areaId: 2, hope: 8, intention: 'Ask for the team' },
    ]);
    expect(changedOutlooks(rows, {}, outlooks, 2026)).toEqual([]);
  });

  it('reads the year’s score and compares it with the hope, met within half a point', () => {
    const board = { span: 'year', periods: ['2025', '2026'], life: new Map([['2026', 6.4]]), areas: [{ area: area(1), scores: new Map([['2025', 8]]) }] } as LifeScoreBoard;
    expect(yearScore(board, null, 2026)).toBe(6.4);
    expect(yearScore(board, 1, 2025)).toBe(8);
    expect(yearScore(board, 1, 2026)).toBeUndefined();
    expect(yearScore(board, 2, 2026)).toBeUndefined();
    expect(compareWithHope(7, 6.6)).toEqual({ kind: 'met' });
    expect(compareWithHope(7, 7.5)).toEqual({ kind: 'met' });
    expect(compareWithHope(7, 7.54)).toEqual({ kind: 'met' });
    expect(compareWithHope(7, 7.56)).toEqual({ kind: 'above', difference: 0.6 });
    expect(compareWithHope(7, 8.2)).toEqual({ kind: 'above', difference: 1.2 });
    expect(compareWithHope(7, 5)).toEqual({ kind: 'below', difference: 2 });
  });

  it('tells a past year from the current one and one ahead, by the writer’s day', () => {
    expect([2025, 2026, 2027].map((year) => yearTense(year, '2026-12-06'))).toEqual(['past', 'current', 'future']);
  });

  it('reads the year from the address, the writer’s own when none or out of range', () => {
    expect(outlookYear('2027', '2026-03-10')).toBe(2027);
    expect([null, 'soon', '1899', '2101', '2026.5'].map((asked) => outlookYear(asked, '2026-03-10'))).toEqual([2026, 2026, 2026, 2026, 2026]);
  });

  it('names the life as a whole, an area with its icon and an archived one', () => {
    expect(outlookRowName({ areaId: null, area: null }, t)).toBe('Life as a whole');
    expect(outlookRowName({ areaId: 3, area: { ...area(3, true), icon: '💼' } }, t)).toBe('💼 Area 3 (archived)');
  });
});
