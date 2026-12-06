import { BadRequestException } from '@nestjs/common';
import { expectApiError } from '@/common/errors/api-error.test-helpers';
import { periodNameOf, periodStartOf } from './life-periods';

describe('life periods', () => {
  it('reads a month and a year as the day they start', () => {
    expect(periodStartOf('month', '2026-03', 'monday')).toBe('2026-03-01');
    expect(periodStartOf('month', '1900-12', 'monday')).toBe('1900-12-01');
    expect(periodStartOf('year', '2100', 'monday')).toBe('2100-01-01');
  });

  it('reads a day as itself, a week as its Monday and a quarter as its first month’s 1st', () => {
    expect(periodStartOf('day', '2024-02-29', 'monday')).toBe('2024-02-29');
    expect(periodStartOf('week', '2026-03-02', 'monday')).toBe('2026-03-02');
    expect(periodStartOf('week', '1900-01-01', 'monday')).toBe('1900-01-01');
    expect(periodStartOf('quarter', '2026-Q1', 'monday')).toBe('2026-01-01');
    expect(periodStartOf('quarter', '2026-Q4', 'monday')).toBe('2026-10-01');
  });

  it('reads a week named by any week start’s first day as the writer’s week holding its fourth day', () => {
    // A Sunday-first week from 1 March 2026 is the Monday-first week from 2 March, and back
    expect(periodStartOf('week', '2026-03-01', 'monday')).toBe('2026-03-02');
    expect(periodStartOf('week', '2026-03-02', 'sunday')).toBe('2026-03-01');
    expect(periodStartOf('week', '2026-02-28', 'monday')).toBe('2026-03-02');
    expect(periodStartOf('week', '2026-03-02', 'saturday')).toBe('2026-02-28');
    expect(periodStartOf('week', '2026-03-01', 'sunday')).toBe('2026-03-01');
    expect(periodStartOf('week', '2026-03-01', 'saturday')).toBe('2026-02-28');
  });

  it('names a period as the API does', () => {
    expect(periodNameOf('month', '2026-03-01')).toBe('2026-03');
    expect(periodNameOf('year', '2026-01-01')).toBe('2026');
    expect(periodNameOf('quarter', '2026-07-01')).toBe('2026-Q3');
    expect(periodNameOf('week', '2026-03-02')).toBe('2026-03-02');
    expect(periodNameOf('day', '2026-03-05')).toBe('2026-03-05');
  });

  it.each([
    ['month', '2026'],
    ['month', '2026-13'],
    ['month', '2026-00'],
    ['month', '2026-3'],
    ['year', '2026-03'],
    ['year', '1899'],
    ['year', '2101'],
    ['year', 'abcd'],
    ['week', '2026-03'],
    ['week', '2026-03-03'],
    ['week', '2026-03-06'],
    ['day', '2026-02-29'],
    ['day', '2026-04-31'],
    ['day', '2026-13-01'],
    ['day', '2026-3-5'],
    ['quarter', '2026-Q5'],
    ['quarter', '2026-Q0'],
    ['quarter', '2026-03'],
    ['quarter', '1899-Q4'],
  ] as const)('refuses a %s named %p', async (frequency, period) => {
    await expectApiError(Promise.resolve().then(() => periodStartOf(frequency, period, 'monday')), BadRequestException, 'LIFE_PERIOD_INVALID');
  });
});
