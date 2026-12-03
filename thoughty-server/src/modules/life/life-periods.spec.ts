import { BadRequestException } from '@nestjs/common';
import { expectApiError } from '@/common/errors/api-error.test-helpers';
import { periodNameOf, periodStartOf } from './life-periods';

describe('life periods', () => {
  it('reads a month and a year as the day they start', () => {
    expect(periodStartOf('month', '2026-03')).toBe('2026-03-01');
    expect(periodStartOf('month', '1900-12')).toBe('1900-12-01');
    expect(periodStartOf('year', '2100')).toBe('2100-01-01');
  });

  it('names a period as the API does', () => {
    expect(periodNameOf('month', '2026-03-01')).toBe('2026-03');
    expect(periodNameOf('year', '2026-01-01')).toBe('2026');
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
  ] as const)('refuses a %s named %p', async (frequency, period) => {
    await expectApiError(Promise.resolve().then(() => periodStartOf(frequency, period)), BadRequestException, 'LIFE_PERIOD_INVALID');
  });
});
