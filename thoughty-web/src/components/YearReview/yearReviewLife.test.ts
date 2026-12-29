import { describe, expect, it } from 'vitest';

import type { LifeLog, LifeLogItem } from '../../services/api';
import type { LifeScoreBoard } from '../Life/lifeAreaScores';
import { area } from '../Life/life.test-helpers';
import { yearLifeSummary } from './yearReviewLife';

const health = area({ id: 1, name: 'Health' });
const work = area({ id: 2, name: 'Work', icon: '💼' });
const board = (span: LifeScoreBoard['span'], life: [string, number][], areas: [typeof health, [string, number][]][] = []): LifeScoreBoard => ({
  span,
  periods: life.map(([period]) => period),
  areas: areas.map(([each, scores]) => ({ area: each, scores: new Map(scores) })),
  life: new Map(life),
});
const books = { id: 3, areaId: 1, name: 'Books' } as LifeLog;
const trips = { id: 4, areaId: 2, name: 'Trips' } as LifeLog;
const item = (id: number, title: string, occurredOn: string | null, status: LifeLogItem['status'] = 'done') => ({ id, title, occurredOn, status }) as LifeLogItem;

describe('yearLifeSummary', () => {
  it('gives the year’s life score, each area’s highest first, the best and hardest months, and what each log did', () => {
    const byYear = board('year', [['2024', 6], ['2025', 7.25]], [[health, [['2025', 6.5]]], [work, [['2025', 8], ['2024', 5]]]]);
    const byMonth = board('month', [['2024-12', 9], ['2025-01', 6], ['2025-02', 8.5], ['2025-03', 5.5], ['2025-04', 8.5]]);
    const items = [
      { item: item(1, 'Dune', '2025-03-02'), log: books },
      { item: item(2, 'Lisbon', '2025-05-10'), log: trips },
      { item: item(3, 'Emma', '2025-01-20'), log: books },
      { item: item(4, 'Kyoto', null, 'wishlist'), log: trips },
      { item: item(5, 'Ulysses', '2025-02-11', 'in_progress'), log: books },
      { item: item(6, 'Old', '2024-06-01'), log: books },
      { item: item(7, 'Middlemarch', '2025-07-01'), log: books },
      { item: item(8, 'Persuasion', '2025-08-01'), log: books },
    ];
    const summary = yearLifeSummary(2025, byYear, byMonth, items);
    expect(summary.life).toBe(7.25);
    expect(summary.areas.map(({ area: each, score }) => [each.name, score])).toEqual([['Work', 8], ['Health', 6.5]]);
    expect(summary.best).toEqual({ month: '2025-02', score: 8.5 });
    expect(summary.worst).toEqual({ month: '2025-03', score: 5.5 });
    expect(summary.logs).toEqual([
      { log: books, count: 4, titles: ['Emma', 'Dune', 'Middlemarch'] },
      { log: trips, count: 1, titles: ['Lisbon'] },
    ]);
  });

  it('has no best month with a single one or equal ones, and nothing for a year without scores or items', () => {
    expect(yearLifeSummary(2025, board('year', []), board('month', [['2025-01', 6]]), []).best).toBeNull();
    expect(yearLifeSummary(2025, board('year', []), board('month', [['2025-01', 6], ['2025-02', 6]]), []).worst).toBeNull();
    expect(yearLifeSummary(2023, board('year', [['2025', 7]]), board('month', []), [{ item: item(1, 'Dune', '2025-03-02'), log: books }])).toEqual({
      life: null, areas: [], best: null, worst: null, logs: [],
    });
  });

  it('leaves sensitive areas out of the year in review summary', () => {
    const secret = area({ id: 9, name: 'Health', sensitive: true });
    const byYear = board('year', [['2025', 8]], [[secret, [['2025', 4]]], [work, [['2025', 8]]]]);
    const summary = yearLifeSummary(2025, byYear, board('month', []), []);
    expect(summary.areas.map(({ area: each }) => each.name)).toEqual(['Work']);
  });
});
