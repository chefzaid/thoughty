import type { components } from '../../src/generated/openapi';
import { fulfillApiError, fulfillJson, type RouteContext } from './mockApp.route-utils';
import { nextSendAt } from './mockApp.routes.opt-in-emails';
import { mockCalendarInUse } from './mockApp.routes.writers-calendar';
import type { MockAppState } from './mockApp.shared';

export type MockDiaryWritingReminder = components['schemas']['DiaryWritingReminderDto'];
type DiaryWritingReminderChanges = components['schemas']['UpdateDiaryWritingReminderDto'];

const DIARY_REMINDER_PATH = /^\/api\/writing-reminder-email\/diaries\/(\d+)$/;

function answer(state: MockAppState) {
  return {
    reminders: [...state.diaryWritingReminders].sort((left, right) => left.diaryId - right.diaryId),
    emailAvailable: state.writingReminderEmail.emailAvailable,
  };
}

/**
 * The diaries' own writing reminder hours as the API answers them: `GET /api/writing-reminder-email/diaries`
 * and `PUT /api/writing-reminder-email/diaries/{diaryId}`, at an hour of the writer's time zone (ADR 0030).
 */
export async function handleDiaryReminderRoutes({ route, request, pathname, state }: RouteContext): Promise<boolean> {
  if (pathname === '/api/writing-reminder-email/diaries' && request.method() === 'GET') {
    await fulfillJson(route, answer(state));
    return true;
  }

  const match = DIARY_REMINDER_PATH.exec(pathname);
  if (!match || request.method() !== 'PUT') return false;

  const diaryId = Number(match[1]);
  const changes = request.postDataJSON() as DiaryWritingReminderChanges;
  if (!state.diaries.some((diary) => diary.id === diaryId)) {
    await fulfillApiError(route, 404, 'DIARY_NOT_FOUND', 'Diary not found');
    return true;
  }

  const others = state.diaryWritingReminders.filter((reminder) => reminder.diaryId !== diaryId);
  if (changes.deliveryHour === null) {
    state.diaryWritingReminders = others;
  } else {
    const { timeZone } = mockCalendarInUse(state);
    state.diaryWritingReminders = [
      ...others,
      { diaryId, deliveryHour: changes.deliveryHour, timeZone, nextSendAt: nextSendAt(changes.deliveryHour, timeZone, 'day') },
    ];
  }
  await fulfillJson(route, answer(state));
  return true;
}
