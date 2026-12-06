import { describe, expect, it } from 'vitest';

import { dayPeriod, daysInMonth, monthPeriod, periodYear, quarterPeriod, shiftMonth, weekPeriod, weeksInYear, yearPeriod } from './lifePeriods';

describe('lifePeriods', () => {
  it('names periods as the API does', () => {
    expect(dayPeriod(2026, 3, 5)).toBe('2026-03-05');
    expect(monthPeriod(2026, 3)).toBe('2026-03');
    expect(quarterPeriod(2026, 2)).toBe('2026-Q2');
    expect(yearPeriod(2026)).toBe('2026');
    expect(periodYear('2026-Q2')).toBe(2026);
  });

  it('numbers ISO weeks from the one holding the first Thursday, each named by its Monday', () => {
    expect(weekPeriod(2026, 1)).toBe('2025-12-29');
    expect(weekPeriod(2026, 10)).toBe('2026-03-02');
    expect(weekPeriod(2021, 1)).toBe('2021-01-04');
    expect([2020, 2021, 2026, 2027].map((year) => weeksInYear(year))).toEqual([53, 52, 53, 52]);
  });

  it('numbers weeks from Sunday or Saturday the same way: week 1 holds 4 January', () => {
    // 4 January 2026 is a Sunday
    expect(weekPeriod(2026, 1, 'sunday')).toBe('2026-01-04');
    expect(weekPeriod(2026, 10, 'sunday')).toBe('2026-03-08');
    expect(weekPeriod(2026, 1, 'saturday')).toBe('2026-01-03');
    expect(weekPeriod(2027, 1, 'sunday')).toBe('2027-01-03');
    expect([2020, 2026, 2027].map((year) => weeksInYear(year, 'sunday'))).toEqual([53, 52, 52]);
  });

  it('counts a month’s days and moves between months', () => {
    expect([daysInMonth(2024, 2), daysInMonth(2026, 2), daysInMonth(2026, 12)]).toEqual([29, 28, 31]);
    expect(shiftMonth(2026, 1, -1)).toEqual({ year: 2025, month: 12 });
    expect(shiftMonth(2026, 12, 1)).toEqual({ year: 2027, month: 1 });
    expect(shiftMonth(2026, 6, 0)).toEqual({ year: 2026, month: 6 });
  });
});
