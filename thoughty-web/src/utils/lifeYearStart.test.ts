import { afterEach, describe, expect, it } from 'vitest';

import {
  DEFAULT_LIFE_YEAR_START_MONTH,
  lifeCalendarYearForRowMonth,
  lifeMonthOrder,
  lifeRowYearForMonth,
  lifeYearRowLabel,
  lifeYearStartMonth,
  parseLifeYearStartMonth,
  setLifeYearStartMonth,
} from './lifeYearStart';

describe('lifeYearStart', () => {
  afterEach(() => setLifeYearStartMonth(DEFAULT_LIFE_YEAR_START_MONTH));

  it('defaults to January (1) and accepts months 1 through 12', () => {
    expect(lifeYearStartMonth()).toBe(1);
    setLifeYearStartMonth('4');
    expect(lifeYearStartMonth()).toBe(4);
    setLifeYearStartMonth(9);
    expect(lifeYearStartMonth()).toBe(9);
    expect(parseLifeYearStartMonth('0')).toBe(1);
    expect(parseLifeYearStartMonth('13')).toBe(1);
    expect(parseLifeYearStartMonth('invalid')).toBe(1);
  });

  it('rotates month columns and maps calendar years for non-January years', () => {
    expect(lifeMonthOrder(1)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    expect(lifeYearRowLabel(2026, 1)).toBe('2026');
    expect(lifeCalendarYearForRowMonth(2026, 2, 1)).toBe(2026);
    expect(lifeRowYearForMonth(2026, 2, 1)).toBe(2026);

    // April start (UK fiscal year): Apr 2025 – Mar 2026 is row 2025 ("2025–2026")
    expect(lifeMonthOrder(4)).toEqual([4, 5, 6, 7, 8, 9, 10, 11, 12, 1, 2, 3]);
    expect(lifeYearRowLabel(2025, 4)).toBe('2025–2026');
    expect(lifeCalendarYearForRowMonth(2025, 4, 4)).toBe(2025);
    expect(lifeCalendarYearForRowMonth(2025, 12, 4)).toBe(2025);
    expect(lifeCalendarYearForRowMonth(2025, 1, 4)).toBe(2026);
    expect(lifeCalendarYearForRowMonth(2025, 3, 4)).toBe(2026);
    expect(lifeRowYearForMonth(2026, 3, 4)).toBe(2025);
    expect(lifeRowYearForMonth(2026, 4, 4)).toBe(2026);
  });
});
