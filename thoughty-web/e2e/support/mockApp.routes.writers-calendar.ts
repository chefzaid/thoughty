import type { components } from '../../src/generated/openapi';
import { fulfillApiError, fulfillJson, isTimeZone, type RouteContext } from './mockApp.route-utils';
import { nextSendAt, type SendPeriod } from './mockApp.routes.opt-in-emails';
import type { MockAppState } from './mockApp.shared';

type Calendar = components['schemas']['WritersCalendarDto'];
type WeekStart = NonNullable<Calendar['weekStart']>;
/** What the mock API holds: the writer's choice (null follows the device) and what the browser reported. */
export type MockWritersCalendar = Pick<Calendar, 'timeZone' | 'weekStart' | 'deviceTimeZone' | 'deviceWeekStart'>;

const DAY_NUMBER: Record<WeekStart, number> = { monday: 1, saturday: 6, sunday: 0 };
const WEEK_STARTS = Object.keys(DAY_NUMBER) as WeekStart[];
const isWeekStart = (value: unknown): value is WeekStart => WEEK_STARTS.includes(value as WeekStart);

/**
 * The mock writer has chosen Monday weeks unless a spec says otherwise, so the specs that do not look at weeks draw
 * them as before whatever the browser's language (en-US starts on Sunday); their zone follows the browser.
 */
export function createMockWritersCalendar(options: Partial<MockWritersCalendar> = {}): MockWritersCalendar {
  return { timeZone: null, weekStart: 'monday', deviceTimeZone: null, deviceWeekStart: null, ...options };
}

/** The zone and week start in use, as the API reads them: the choice, else the device's, else Europe/Paris and Monday. */
export function mockCalendarInUse(state: MockAppState): { timeZone: string; weekStart: WeekStart } {
  const { calendar } = state;
  return {
    timeZone: calendar.timeZone ?? calendar.deviceTimeZone ?? 'Europe/Paris',
    weekStart: [calendar.weekStart, calendar.deviceWeekStart].find(isWeekStart) ?? 'monday',
  };
}

const addDays = (day: string, days: number) => new Date(Date.parse(`${day}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
const weekStartOf = (day: string, weekStart: WeekStart) =>
  addDays(day, -((new Date(`${day}T00:00:00Z`).getUTCDay() - DAY_NUMBER[weekStart] + 7) % 7));

/** A week named by any week start's first day, as the writer's week holding its fourth day (ADR 0030). */
export function writersWeekOf(state: MockAppState, frequency: string, period: string): string {
  return frequency === 'week' ? weekStartOf(addDays(period, 3), mockCalendarInUse(state).weekStart) : period;
}

function answer(state: MockAppState): Calendar {
  const inUse = mockCalendarInUse(state);
  return { ...state.calendar, effectiveTimeZone: inUse.timeZone, effectiveWeekStart: inUse.weekStart };
}

const EMAIL_PERIODS: Array<['onThisDayEmail' | 'monthlyRecapEmail' | 'writingReminderEmail' | 'yearReviewEmail', SendPeriod]> = [
  ['onThisDayEmail', 'day'], ['monthlyRecapEmail', 'month'], ['writingReminderEmail', 'day'], ['yearReviewEmail', 'year'],
];

/** Moves reminders and weekly values as the API does when the zone or week start in use changes. */
function follow(state: MockAppState, before: { timeZone: string; weekStart: WeekStart }) {
  const after = mockCalendarInUse(state);
  if (after.weekStart !== before.weekStart) {
    const weekly = new Set(state.life.metrics.filter((metric) => metric.frequency === 'week').map((metric) => metric.id));
    const move = (metricId: number | null, period: string | null) => (metricId !== null && weekly.has(metricId) && period ? writersWeekOf(state, 'week', period) : period);
    state.life.values = state.life.values.map((value) => ({ ...value, period: move(value.metricId, value.period) ?? value.period }));
    state.life.entryLinks = state.life.entryLinks.map((link) => ({ ...link, period: move(link.metricId, link.period) }));
  }
  for (const [key, period] of EMAIL_PERIODS) {
    const email = state[key];
    state[key] = { ...email, timeZone: after.timeZone, nextSendAt: email.enabled ? nextSendAt(email.deliveryHour, after.timeZone, period) : null };
  }
  state.diaryWritingReminders = state.diaryWritingReminders.map((reminder) => ({
    ...reminder, timeZone: after.timeZone, nextSendAt: nextSendAt(reminder.deliveryHour, after.timeZone, 'day'),
  }));
}

/** `/api/config/calendar` as the API answers it: the writer's time zone and week start, and what their browser reports. */
export async function handleWritersCalendarRoutes({ route, request, pathname, state }: RouteContext): Promise<boolean> {
  if (pathname !== '/api/config/calendar' && pathname !== '/api/config/calendar/device') return false;
  const method = request.method();
  if (method === 'GET' && pathname === '/api/config/calendar') {
    await fulfillJson(route, answer(state));
    return true;
  }
  if (method !== 'PUT') return false;
  const body = request.postDataJSON() as { timeZone: string | null; weekStart: WeekStart | null };
  const device = pathname.endsWith('/device');
  if ((body.timeZone !== null || device) && !isTimeZone(body.timeZone)) {
    await fulfillApiError(route, 400, 'VALIDATION_FAILED', 'Unknown time zone');
    return true;
  }
  const before = mockCalendarInUse(state);
  state.calendar = device
    ? { ...state.calendar, deviceTimeZone: body.timeZone, deviceWeekStart: body.weekStart }
    : { ...state.calendar, timeZone: body.timeZone, weekStart: body.weekStart };
  follow(state, before);
  await fulfillJson(route, answer(state));
  return true;
}
