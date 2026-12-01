import { afterEach, describe, expect, it, vi } from 'vitest';
import { formatEntryDate, writersDayOf, writersToday } from './entryDate';
import { browserTimeZone } from './timeZone';

describe('the writer’s day', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('formats a date as its local day', () => {
    expect(formatEntryDate(new Date(2026, 2, 9, 23, 59))).toBe('2026-03-09');
  });

  it.each([
    // 10:30 UTC on 31 October: 00:30 on 1 November in Kiritimati (UTC+14), 23:30 on 30 October in Pago Pago (UTC-11)
    ['Pacific/Kiritimati', '2026-10-31T10:30:00Z', '2026-11-01'],
    ['Pacific/Pago_Pago', '2026-10-31T10:30:00Z', '2026-10-30'],
    ['Pacific/Kiritimati', '2026-12-31T10:00:00Z', '2027-01-01'],
    ['Pacific/Pago_Pago', '2027-01-01T10:59:00Z', '2026-12-31'],
    ['UTC', '2026-10-31T10:30:00Z', '2026-10-31'],
  ])('is the day on the writer’s clock in %s at %s', (timeZone, instant, day) => {
    expect(writersToday(new Date(instant), timeZone)).toBe(day);
  });

  it('reads the browser’s clock and time zone by default', () => {
    // The test runner's zone is the browser's here: the day is that of the local clock, a second before midnight
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 31, 23, 59, 59) });
    expect(writersToday()).toBe('2026-12-31');
  });
});

describe('the writer’s day of a moment', () => {
  it.each([
    // 00:30 on 20 July in Paris (UTC+2) is 22:30 on 19 July on the UTC clock
    ['Europe/Paris', '2026-07-19T22:30:00.000Z', '2026-07-20'],
    ['UTC', '2026-07-19T22:30:00.000Z', '2026-07-19'],
    // 21:00 on 31 December in Pago Pago (UTC-11), already 1 January on the UTC clock
    ['Pacific/Pago_Pago', '2027-01-01T08:00:00.000Z', '2026-12-31'],
  ])('is the day on the clock in %s of %s', (timeZone, instant, day) => {
    expect(writersDayOf(instant, timeZone)).toBe(day);
  });

  it('reads the browser’s time zone by default', () => {
    expect(writersDayOf('2026-07-19T22:30:00.000Z')).toBe(writersDayOf('2026-07-19T22:30:00.000Z', browserTimeZone()));
  });
});
