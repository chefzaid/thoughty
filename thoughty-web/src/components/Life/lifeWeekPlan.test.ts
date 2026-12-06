import { afterEach, describe, expect, it } from 'vitest';

import type { LifeValue } from '../../services/api';
import { setWritersCalendar } from '../../utils/writersCalendar';
import { metric } from './life.test-helpers';
import { canBePlanned, isoWeekdayOf, isoWeekdaysInOrder, plannedDaysIn, plannedMetrics, planPeriods, planWeek } from './lifeWeekPlan';
import { lifeCellKey } from './lifeValues';

const lifting = metric({ id: 9, type: 'number', minValue: 0, maxValue: 31, labels: [], plannedDays: [1, 3, 5] });
const walked = metric({ id: 3, type: 'boolean', frequency: 'day', minValue: 0, maxValue: 1, labels: [], plannedDays: [1, 6] });
const valuesOf = (entries: [number, string, number | null][]) => new Map(entries.map(([metricId, period, number]): [string, LifeValue] => [
  lifeCellKey(metricId, period), { metricId, period, value: number, text: null, notApplicable: number === null, counted: false },
]));
const always = { start: null, end: null };

describe('the typical week program', () => {
  afterEach(() => setWritersCalendar({ timeZone: 'Europe/Paris', weekStart: 'monday' }));

  it('plans a daily yes or no or a count of days, in the writer’s week order', () => {
    expect(canBePlanned(walked)).toBe(true);
    expect(canBePlanned(lifting)).toBe(true);
    expect(canBePlanned(metric({ type: 'rating' }))).toBe(false);
    expect(plannedMetrics([lifting, walked, metric({ id: 2 }), { ...lifting, id: 10, archived: true }]).map((item) => item.id)).toEqual([9, 3]);
    expect(isoWeekdayOf('2026-12-06')).toBe(7);
    expect(isoWeekdaysInOrder()).toEqual([1, 2, 3, 4, 5, 6, 7]);
    setWritersCalendar({ timeZone: 'America/New_York', weekStart: 'sunday' });
    expect(isoWeekdaysInOrder()).toEqual([7, 1, 2, 3, 4, 5, 6]);
  });

  it('counts the days a period plans, within the metric’s dates', () => {
    // December 2026 starts on a Tuesday: 4 Mondays, 5 Wednesdays and 4 Fridays
    expect(plannedDaysIn(lifting, '2026-12', always)).toBe(13);
    expect(plannedDaysIn(lifting, '2026-12', { start: '2026-12-15', end: null })).toBe(7);
  });

  it('shows this week’s days of a daily yes or no, planned or not, with what happened', () => {
    const days = planWeek(walked, valuesOf([[3, '2026-11-30', 1], [3, '2026-12-01', 1], [3, '2026-12-05', null]]), always, '2026-12-05');
    expect(days.map((day) => [day.day.slice(8), day.planned, day.done, day.upcoming])).toEqual([
      ['30', true, true, false], ['01', false, true, false], ['02', false, null, false], ['03', false, null, false],
      ['04', false, null, false], ['05', true, null, true], ['06', false, null, true],
    ]);
  });

  it('compares the last periods of a count of days, planned beside done', () => {
    const periods = planPeriods(lifting, valuesOf([[9, '2026-11', 12], [9, '2026-10', null]]), { start: '2026-09-01', end: null }, '2026-12-06');
    expect(periods).toEqual([
      { period: '2026-09', planned: 13, done: null },
      { period: '2026-10', planned: 13, done: null },
      { period: '2026-11', planned: 13, done: 12 },
      { period: '2026-12', planned: 13, done: null },
    ]);
  });
});
