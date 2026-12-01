import { Injectable } from '@nestjs/common';
import { ConfigService as NestConfigService } from '@nestjs/config';
import { DataSource } from 'typeorm';
import { EmailService, type RenderedEmail } from '@/modules/auth/services/email.service';
import { ConfigService } from '@/modules/config';
import {
  type DueOptInEmail,
  OptInEmailDeliveryService,
  type OptInEmailLinks,
} from '@/modules/opt-in-email/opt-in-email-delivery.service';
import { StatsStreakService } from '@/modules/stats/stats-streak.service';
import { buildWritingReminderEmail, type WritingReminder } from './writing-reminder-email-content';
import { WRITING_REMINDER_SCHEDULE } from './writing-reminder-schedule';
import { WritingReminderPushChannel } from './writing-reminder-push';

/**
 * Sends the diaries' own writing reminders that are due: at most one per diary and local day, only on a
 * day without an entry in that diary, to the verified address of a live account and to each device the
 * writer turned the reminder on for. They share the account reminder's unsubscribe link, which stops every
 * writing reminder email (a device's are turned off on it, or in Profile).
 */
@Injectable()
export class DiaryWritingReminderDeliveryService extends OptInEmailDeliveryService<WritingReminder> {
  protected readonly table = 'diary_writing_reminders';
  protected readonly keyColumn = 'diary_id';
  protected readonly kind = 'writing-reminder';
  protected readonly schedule = WRITING_REMINDER_SCHEDULE;
  protected readonly label = 'Diary writing reminder';
  protected readonly oneClickPath = '/api/email-unsubscribe';

  constructor(
    dataSource: DataSource,
    private readonly streakService: StatsStreakService,
    configService: ConfigService,
    emailService: EmailService,
    nestConfigService: NestConfigService,
    protected readonly companion: WritingReminderPushChannel,
  ) {
    super(dataSource, configService, emailService, nestConfigService);
  }

  /** Nothing on a day already written in the diary; otherwise the diary's streak that writing today would carry on. */
  protected async collect({ userId, localDate, diaryId }: DueOptInEmail): Promise<WritingReminder | null> {
    const streak = await this.streakService.getStreak(userId, diaryId ?? undefined, localDate);
    return streak.writtenToday ? null : { diaryId, currentStreak: streak.currentStreak, source: 'diary' };
  }

  protected render(reminder: WritingReminder, _due: DueOptInEmail, links: OptInEmailLinks): RenderedEmail {
    return buildWritingReminderEmail({ ...links, reminder });
  }
}
