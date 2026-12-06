import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  deviceTimeZone,
  deviceWeekStart,
  effectiveCalendar,
  mondayFirstOrder,
  setWritersCalendar,
  weekdayIndex,
  weekdaysFrom,
  weekStartOf,
  writersCalendar,
  writersTimeZone,
  writersWeekStart,
} from './writersCalendar';

describe('writersCalendar', () => {
  afterEach(() => vi.restoreAllMocks());

  it('reads the first day of the week of a language and region, as Intl.Locale knows it', () => {
    expect(deviceWeekStart('fr-FR')).toBe('monday');
    expect(deviceWeekStart('en-US')).toBe('sunday');
    expect(deviceWeekStart('ar-EG')).toBe('saturday');
    // The Maldives start on Friday, which the app does not offer; a broken tag tells nothing
    expect(deviceWeekStart('dv-MV')).toBeNull();
    expect(deviceWeekStart('not a language!')).toBeNull();
  });

  it('reads getWeekInfo() where the browser has it, and the older weekInfo otherwise', () => {
    const getWeekInfo = vi.fn(() => ({ firstDay: 6 }));
    const Original = Intl.Locale;
    vi.spyOn(Intl, 'Locale').mockImplementation(function Locale(tag: string) {
      return Object.assign(new Original(tag), { getWeekInfo });
    } as unknown as typeof Intl.Locale);
    expect(deviceWeekStart('en-GB')).toBe('saturday');
    expect(getWeekInfo).toHaveBeenCalled();
  });

  it('reads this browser’s zone, or nothing when it cannot tell', () => {
    expect(deviceTimeZone()).toBeTruthy();
    vi.spyOn(Intl, 'DateTimeFormat').mockImplementation(() => { throw new Error('no Intl'); });
    expect(deviceTimeZone()).toBeNull();
  });

  it('uses the writer’s choice, else the browser’s, else Europe/Paris and Monday', () => {
    expect(effectiveCalendar({ timeZone: 'Asia/Tokyo', weekStart: 'saturday' })).toEqual({ timeZone: 'Asia/Tokyo', weekStart: 'saturday' });
    const device = effectiveCalendar();
    expect(device.timeZone).toBe(deviceTimeZone());
    vi.spyOn(Intl, 'DateTimeFormat').mockImplementation(() => { throw new Error('no Intl'); });
    vi.spyOn(Intl, 'Locale').mockImplementation(() => { throw new Error('no Intl'); });
    expect(effectiveCalendar({ timeZone: null, weekStart: null })).toEqual({ timeZone: 'Europe/Paris', weekStart: 'monday' });
  });

  it('keeps the calendar in use for the writer’s day and weeks', () => {
    setWritersCalendar({ timeZone: 'America/New_York', weekStart: 'sunday' });
    expect(writersCalendar()).toEqual({ timeZone: 'America/New_York', weekStart: 'sunday' });
    expect(writersTimeZone()).toBe('America/New_York');
    expect(writersWeekStart()).toBe('sunday');
    // Wednesday 4 March 2026
    expect(weekStartOf('2026-03-04')).toBe('2026-03-01');
    expect(weekStartOf('2026-03-04', 'monday')).toBe('2026-03-02');
    expect(weekStartOf('2026-03-04', 'saturday')).toBe('2026-02-28');
  });

  it('orders the days of the week from the writer’s first day', () => {
    expect(weekdaysFrom('monday')).toEqual([1, 2, 3, 4, 5, 6, 0]);
    expect(weekdaysFrom('sunday')).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(weekdaysFrom('saturday')).toEqual([6, 0, 1, 2, 3, 4, 5]);
    expect(weekdayIndex(0, 'monday')).toBe(6);
    expect(weekdayIndex(0, 'sunday')).toBe(0);
    expect(mondayFirstOrder('monday')).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(mondayFirstOrder('sunday')).toEqual([6, 0, 1, 2, 3, 4, 5]);
    expect(mondayFirstOrder('saturday')).toEqual([5, 6, 0, 1, 2, 3, 4]);
  });
});
