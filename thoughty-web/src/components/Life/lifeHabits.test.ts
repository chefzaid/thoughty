import { describe, expect, it } from 'vitest';

import type { LifeValue } from '../../services/api';
import { metric } from './life.test-helpers';
import { habitMark, habitsOf, habitStreak, recentHabitMarks } from './lifeHabits';
import { lifeCellKey } from './lifeValues';

const stretched = metric({ id: 3, type: 'boolean', frequency: 'day', minValue: 0, maxValue: 1, labels: [], habit: true });
const values = (entries: [string, number | null][]) => new Map(entries.map(([period, number]): [string, LifeValue] => [
  lifeCellKey(3, period), { metricId: 3, period, value: number, text: null, notApplicable: number === null, counted: false },
]));
const always = { start: null, end: null };

describe('habits', () => {
  it('lists the tracked daily and weekly yes or no metrics marked as habits', () => {
    expect(habitsOf([stretched, { ...stretched, id: 4, archived: true }, { ...stretched, id: 5, frequency: 'month' }, metric({ habit: false })]).map((item) => item.id)).toEqual([3]);
  });

  it('counts the days in a row up to today, or up to yesterday while today is open, passing over days that do not apply', () => {
    const done = values([['2026-12-01', 1], ['2026-12-02', 1], ['2026-12-03', null], ['2026-12-04', 1], ['2026-12-05', 1]]);
    expect(habitStreak(stretched, done, always, '2026-12-06')).toBe(4);
    expect(habitStreak(stretched, new Map([...done, ...values([['2026-12-06', 1]])]), always, '2026-12-06')).toBe(5);
    expect(habitStreak(stretched, values([['2026-12-04', 1], ['2026-12-05', 0]]), always, '2026-12-06')).toBe(0);
    // A streak stops where the habit's dates start
    expect(habitStreak(stretched, done, { start: '2026-12-04', end: null }, '2026-12-06')).toBe(2);
  });

  it('marks the last seven periods, the current one last', () => {
    const marks = recentHabitMarks(stretched, values([['2026-12-05', 1], ['2026-12-04', 0], ['2026-12-03', null]]), { start: '2026-12-01', end: null }, '2026-12-06');
    expect(marks.map((mark) => mark.mark)).toEqual(['outside', 'notDone', 'notDone', 'skipped', 'notDone', 'done', 'notDone']);
    expect(marks.at(-1)?.period).toBe('2026-12-06');
    expect(habitMark({ id: 3, frequency: 'week' }, '2026-11-30', values([['2026-11-30', 1]]), always)).toBe('done');
  });
});
