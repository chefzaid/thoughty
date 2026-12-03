import { Injectable } from '@nestjs/common';
import type { DueOptInEmail, OptInCompanionChannel, OptInDeliveryContext } from '@/modules/opt-in-email/opt-in-email-delivery.service';
import type { EmailLanguage } from '@/modules/opt-in-email/opt-in-email-layout';
import { nextDailySend } from '@/modules/opt-in-email/opt-in-email-schedule';
import { PushDeliveryService, PushDevicesService, type PushNotificationPayload } from '@/modules/push-notifications';
import { type WritingReminder, writingReminderPath, writingReminderStreakLine } from './writing-reminder-email-content';

/** SQL on a writing reminder row `s`: its writer has a device with the reminder on, so it is due even with the email off. */
export const HAS_PUSH_DEVICE_SQL = 'EXISTS (SELECT 1 FROM push_subscriptions p WHERE p.user_id = s.user_id)';

const COPY: Record<EmailLanguage, { title: string; body: string }> = {
  en: { title: 'Time to write', body: 'You haven’t written today yet. A few lines are enough.' },
  fr: { title: 'Un moment pour écrire', body: 'Vous n’avez pas encore écrit aujourd’hui. Quelques lignes suffisent.' },
  es: { title: 'Un momento para escribir', body: 'Todavía no has escrito hoy. Bastan unas líneas.' },
};

/** The shortest time a push service keeps a reminder for an offline device, in seconds. */
const MIN_TTL_SECONDS = 60;

/**
 * The writing reminder as a notification: "Time to write" and a short line in the writer's language (the streak
 * an entry today carries on, left out in quiet mode), opening the composer on the reminder's diary, as the email's
 * link does. It holds nothing from the journal.
 */
export function buildWritingReminderPush(reminder: WritingReminder, context: Pick<OptInDeliveryContext, 'language' | 'quietMode'>): PushNotificationPayload {
  const copy = COPY[context.language];
  return {
    title: copy.title,
    body: writingReminderStreakLine(context.language, reminder.currentStreak, context.quietMode) ?? copy.body,
    url: writingReminderPath(reminder.diaryId),
    tag: `writing-reminder-${reminder.diaryId ?? 'all'}`,
  };
}

/** Seconds until the writer's day is over: a reminder still waiting for an offline device by then is about a day gone. */
export function secondsLeftInDay(now: Date, timeZone: string): number {
  return Math.max(MIN_TTL_SECONDS, Math.floor((nextDailySend(now, 0, timeZone).getTime() - now.getTime()) / 1000));
}

/**
 * The writing reminder's push channel, beside its email on the same schedule: it reaches every device the writer
 * turned "Writing reminder on this device" on for, whether the email is on or not.
 */
@Injectable()
export class WritingReminderPushChannel implements OptInCompanionChannel<WritingReminder> {
  constructor(
    private readonly delivery: PushDeliveryService,
    private readonly devices: PushDevicesService,
  ) {}

  async isReady(userId: number): Promise<boolean> {
    return this.delivery.isConfigured() && (await this.devices.hasDevices(userId));
  }

  async send(reminder: WritingReminder, due: DueOptInEmail, context: OptInDeliveryContext): Promise<boolean> {
    const delivered = await this.delivery.sendToUser(due.userId, buildWritingReminderPush(reminder, context), {
      ttl: secondsLeftInDay(new Date(), due.timeZone),
      topic: 'writing-reminder',
    });
    return delivered > 0;
  }
}
