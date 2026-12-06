import type { WritersCalendar } from './writers-calendar';

/** A stand-in for `WritersCalendarService` in unit tests: the writer's zone and week start, Europe/Paris and Monday unless given. */
export const calendarDouble = (calendar: Partial<WritersCalendar> = {}) => ({
  effective: jest.fn().mockResolvedValue({ timeZone: 'Europe/Paris', weekStart: 'monday', ...calendar }),
});
