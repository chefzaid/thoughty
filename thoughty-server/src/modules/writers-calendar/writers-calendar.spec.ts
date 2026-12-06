import { invalidPropertiesLikeApi } from '@/common/validation/dto-validation.test-helpers';
import { ReportDeviceCalendarDto, UpdateWritersCalendarDto } from './dto';
import { WritersCalendarController } from './writers-calendar.controller';
import { WritersCalendarService } from './writers-calendar.service';
import { addDays, effectiveCalendar, isoDayOf, weekOfFourthDay, weekStartOf, weekStartSql } from './writers-calendar';

const stored = (changes: object = {}) => ({ timeZone: null, weekStart: null, deviceTimeZone: null, deviceWeekStart: null, ...changes });

describe('the writer’s calendar', () => {
  it('uses the writer’s choice, else the device’s, else Europe/Paris and Monday', () => {
    expect(effectiveCalendar(stored())).toEqual({ timeZone: 'Europe/Paris', weekStart: 'monday' });
    expect(effectiveCalendar(stored({ deviceTimeZone: 'America/New_York', deviceWeekStart: 'sunday' })))
      .toEqual({ timeZone: 'America/New_York', weekStart: 'sunday' });
    expect(effectiveCalendar(stored({ timeZone: 'Asia/Tokyo', weekStart: 'saturday', deviceTimeZone: 'America/New_York', deviceWeekStart: 'sunday' })))
      .toEqual({ timeZone: 'Asia/Tokyo', weekStart: 'saturday' });
    // A week start the app does not know is no week start
    expect(effectiveCalendar(stored({ weekStart: 'friday' })).weekStart).toBe('monday');
  });

  it('finds the first day of a week from Monday, Sunday or Saturday', () => {
    // Wednesday 4 March 2026
    expect(weekStartOf('2026-03-04', 'monday')).toBe('2026-03-02');
    expect(weekStartOf('2026-03-04', 'sunday')).toBe('2026-03-01');
    expect(weekStartOf('2026-03-04', 'saturday')).toBe('2026-02-28');
    expect(weekStartOf('2026-03-01', 'monday')).toBe('2026-02-23');
    expect(weekStartOf('2026-03-01', 'sunday')).toBe('2026-03-01');
    expect(isoDayOf('2026-03-01')).toBe(7);
    expect(addDays('2026-02-28', 1)).toBe('2026-03-01');
  });

  it('moves a week to the week of another start that holds its fourth day, and back', () => {
    expect(weekOfFourthDay('2026-03-02', 'sunday')).toBe('2026-03-01');
    expect(weekOfFourthDay('2026-03-01', 'monday')).toBe('2026-03-02');
    expect(weekOfFourthDay('2026-03-02', 'saturday')).toBe('2026-02-28');
    expect(weekOfFourthDay('2026-02-28', 'monday')).toBe('2026-03-02');
    expect(weekOfFourthDay('2026-03-01', 'saturday')).toBe('2026-02-28');
    expect(weekOfFourthDay('2026-02-28', 'sunday')).toBe('2026-03-01');
  });

  it('writes the same rule in SQL', () => {
    expect(weekStartSql('e.date', '$3')).toBe('((e.date)::date - ((EXTRACT(ISODOW FROM (e.date)::date)::int - ($3)::int + 7) % 7))');
  });
});

describe('writers calendar DTOs', () => {
  it('takes a zone and a week start, each null to follow the device', async () => {
    await expect(invalidPropertiesLikeApi(UpdateWritersCalendarDto, { timeZone: 'Asia/Tokyo', weekStart: 'sunday' })).resolves.toEqual([]);
    await expect(invalidPropertiesLikeApi(UpdateWritersCalendarDto, { timeZone: null, weekStart: null })).resolves.toEqual([]);
    await expect(invalidPropertiesLikeApi(UpdateWritersCalendarDto, { timeZone: 'Mars/Olympus', weekStart: 'friday' }))
      .resolves.toEqual(['timeZone', 'weekStart']);
    await expect(invalidPropertiesLikeApi(UpdateWritersCalendarDto, { timeZone: '+05:30', weekStart: null })).resolves.toEqual(['timeZone']);
  });

  it('takes the browser’s zone, and its week start or null', async () => {
    await expect(invalidPropertiesLikeApi(ReportDeviceCalendarDto, { timeZone: 'America/New_York', weekStart: 'sunday' })).resolves.toEqual([]);
    await expect(invalidPropertiesLikeApi(ReportDeviceCalendarDto, { timeZone: 'America/New_York', weekStart: null })).resolves.toEqual([]);
    await expect(invalidPropertiesLikeApi(ReportDeviceCalendarDto, { timeZone: null, weekStart: 'monday' })).resolves.toEqual(['timeZone']);
    await expect(invalidPropertiesLikeApi(ReportDeviceCalendarDto, { timeZone: 'UTC', weekStart: 'monday', userId: 3 })).resolves.toEqual(['userId']);
  });
});

describe('WritersCalendarService', () => {
  const setUp = (row: object | undefined) => {
    const manager = { query: jest.fn().mockImplementation(async (sql: string) => (sql.includes('FROM users WHERE id') && row ? [row] : [])) };
    const dataSource = { manager, transaction: jest.fn(async (work: (runner: typeof manager) => unknown) => work(manager)) };
    return { manager, service: new WritersCalendarService(dataSource as never) };
  };
  const sql = (manager: { query: jest.Mock }) => manager.query.mock.calls.map(([text]) => text as string);

  it('reads the writer’s choice, their device’s and what is used', async () => {
    const { service } = setUp(stored({ deviceTimeZone: 'America/New_York', deviceWeekStart: 'sunday' }));
    await expect(service.get(7)).resolves.toEqual({
      timeZone: null, weekStart: null, deviceTimeZone: 'America/New_York', deviceWeekStart: 'sunday',
      effectiveTimeZone: 'America/New_York', effectiveWeekStart: 'sunday',
    });
    await expect(setUp(undefined).service.effective(7)).resolves.toEqual({ timeZone: 'Europe/Paris', weekStart: 'monday' });
    await expect(setUp(stored({ weekStart: 'tuesday' })).service.get(7)).resolves.toMatchObject({ weekStart: null, effectiveWeekStart: 'monday' });
  });

  it('saves a choice under the writer’s lock, in the zone’s own spelling, and moves reminders and weekly values when what is used changes', async () => {
    const { manager, service } = setUp(stored());
    await expect(service.update(7, { timeZone: 'asia/tokyo', weekStart: 'sunday' })).resolves.toMatchObject({
      timeZone: 'Asia/Tokyo', weekStart: 'sunday', effectiveTimeZone: 'Asia/Tokyo', effectiveWeekStart: 'sunday',
    });
    expect(sql(manager)[0]).toContain('FOR UPDATE');
    expect(manager.query).toHaveBeenCalledWith(expect.stringContaining('UPDATE users SET time_zone = $2'), [7, 'Asia/Tokyo', 'sunday', null, null]);
    expect(sql(manager).some((text) => text.startsWith('UPDATE life_metric_values'))).toBe(true);
    expect(sql(manager).some((text) => text.includes('FROM life_check_in_reminders'))).toBe(true);
  });

  it('keeps weekly values where they are while the week start in use stays the same', async () => {
    const { manager, service } = setUp(stored({ weekStart: 'monday' }));
    await service.reportDevice(7, { timeZone: 'America/New_York', weekStart: 'sunday' });
    expect(manager.query).toHaveBeenCalledWith(expect.stringContaining('UPDATE users'), [7, null, 'monday', 'America/New_York', 'sunday']);
    expect(sql(manager).some((text) => text.startsWith('UPDATE life_metric_values'))).toBe(false);

    const following = setUp(stored({ weekStart: 'monday', deviceWeekStart: 'sunday' }));
    await following.service.update(7, { timeZone: null, weekStart: null });
    expect(sql(following.manager).some((text) => text.startsWith('UPDATE life_metric_values'))).toBe(true);
  });

  it('is what the controller reads and saves', async () => {
    const service = { get: jest.fn(), update: jest.fn(), reportDevice: jest.fn() };
    const controller = new WritersCalendarController(service as never);
    const user = { userId: 7 } as never;
    await controller.get(user);
    await controller.update(user, { timeZone: null, weekStart: 'sunday' });
    await controller.reportDevice(user, { timeZone: 'UTC', weekStart: null });
    expect(service.get).toHaveBeenCalledWith(7);
    expect(service.update).toHaveBeenCalledWith(7, { timeZone: null, weekStart: 'sunday' });
    expect(service.reportDevice).toHaveBeenCalledWith(7, { timeZone: 'UTC', weekStart: null });
  });
});
