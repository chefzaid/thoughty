import { NotFoundException } from '@nestjs/common';
import { expectApiError } from '@/common/errors/api-error.test-helpers';
import { calendarDouble } from '@/modules/writers-calendar/writers-calendar.test-helpers';
import { DiaryWritingReminderService } from './diary-writing-reminder.service';

describe('DiaryWritingReminderService', () => {
  let reminders: { find: jest.Mock; upsert: jest.Mock; delete: jest.Mock; update: jest.Mock };
  let calendar: ReturnType<typeof calendarDouble>;
  let diaries: { exists: jest.Mock };
  let users: { findOne: jest.Mock };
  let emailService: { isConfigured: jest.Mock };
  let service: DiaryWritingReminderService;

  beforeEach(() => {
    // 18:00 UTC on 22 November 2026 is 19:00 in Paris.
    jest.useFakeTimers({ now: new Date('2026-11-22T18:00:00Z') });
    reminders = {
      find: jest.fn().mockResolvedValue([]),
      upsert: jest.fn().mockResolvedValue(undefined),
      delete: jest.fn().mockResolvedValue(undefined),
      update: jest.fn().mockResolvedValue(undefined),
    };
    calendar = calendarDouble();
    diaries = { exists: jest.fn().mockResolvedValue(true) };
    users = { findOne: jest.fn().mockResolvedValue({ id: 3, email: 'writer@example.com', emailVerified: true }) };
    emailService = { isConfigured: jest.fn().mockReturnValue(true) };
    service = new DiaryWritingReminderService(reminders as never, diaries as never, users as never, emailService as never, calendar as never);
  });

  afterEach(() => jest.useRealTimers());

  it('lists the writer’s enabled diary reminders, and whether email can reach them', async () => {
    reminders.find.mockResolvedValue([
      { diaryId: 4, deliveryHour: 7, timeZone: 'Europe/Paris', nextSendAt: new Date('2026-11-23T06:00:00Z') },
    ]);

    await expect(service.list(3)).resolves.toEqual({
      reminders: [{ diaryId: 4, deliveryHour: 7, timeZone: 'Europe/Paris', nextSendAt: '2026-11-23T06:00:00.000Z' }],
      emailAvailable: true,
    });
    expect(reminders.find).toHaveBeenCalledWith({ where: { userId: 3, enabled: true }, order: { diaryId: 'ASC' } });

    users.findOne.mockResolvedValue({ id: 3, email: 'writer@example.com', emailVerified: false });
    expect((await service.list(3)).emailAvailable).toBe(false);
  });

  it('gives a diary its hour in the writer’s time zone', async () => {
    await service.update(3, 4, { deliveryHour: 20 });

    expect(diaries.exists).toHaveBeenCalledWith({ where: { id: 4, userId: 3 } });
    expect(reminders.upsert).toHaveBeenCalledWith(
      { diaryId: 4, userId: 3, enabled: true, deliveryHour: 20, timeZone: 'Europe/Paris', nextSendAt: new Date('2026-11-22T19:00:00Z') },
      ['diaryId'],
    );
  });

  it('follows the zone of the writer’s profile, and schedules the hour as it next comes round there', async () => {
    calendar.effective.mockResolvedValue({ timeZone: 'Asia/Tokyo', weekStart: 'monday' });

    await service.update(3, 4, { deliveryHour: 7 });

    // 18:00 UTC is 03:00 on the 23rd in Tokyo, so 07:00 there is still ahead that day.
    expect(reminders.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ timeZone: 'Asia/Tokyo', nextSendAt: new Date('2026-11-22T22:00:00Z') }),
      ['diaryId'],
    );
  });

  it('removes the diary’s own hour with null', async () => {
    await service.update(3, 4, { deliveryHour: null });

    expect(reminders.delete).toHaveBeenCalledWith({ diaryId: 4, userId: 3 });
    expect(reminders.upsert).not.toHaveBeenCalled();
  });

  it('refuses another writer’s diary', async () => {
    diaries.exists.mockResolvedValue(false);
    await expectApiError(service.update(3, 99, { deliveryHour: 7 }), NotFoundException, 'DIARY_NOT_FOUND');
    expect(reminders.upsert).not.toHaveBeenCalled();
    expect(reminders.delete).not.toHaveBeenCalled();
  });

});
