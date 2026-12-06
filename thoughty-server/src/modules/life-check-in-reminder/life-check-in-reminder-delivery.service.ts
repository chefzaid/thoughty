import { Injectable } from '@nestjs/common';
import { ConfigService as NestConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { FeatureFlagsService } from '@/common/feature-flags';
import { LifeCheckInReminder } from '@/database/entities';
import { EmailService, type RenderedEmail } from '@/modules/auth/services/email.service';
import { ConfigService } from '@/modules/config';
import { LifeCheckInService } from '@/modules/life/life-check-in.service';
import {
  type DueOptInEmail,
  type OptInCompanionChannel,
  type OptInDeliveryContext,
  OptInEmailDeliveryService,
  type OptInEmailLinks,
} from '@/modules/opt-in-email/opt-in-email-delivery.service';
import { PushDeliveryService, PushDevicesService } from '@/modules/push-notifications';
import { secondsLeftInDay } from '@/modules/writing-reminder-email/writing-reminder-push';
import { buildCheckInReminderEmail, buildCheckInReminderPush, type CheckInReminder } from './life-check-in-reminder-content';
import { CHECK_IN_REMINDER_SCHEDULE } from './life-check-in-reminder-schedule';

/** SQL on a reminder row `s`: notifications are on and the writer has a device to send them to. */
const PUSH_DUE_SQL = 's.push AND EXISTS (SELECT 1 FROM push_subscriptions p WHERE p.user_id = s.user_id)';

/** The check-in reminder as a notification on every device the writer turned reminders on for, when `push` is on. */
@Injectable()
export class LifeCheckInReminderPushChannel implements OptInCompanionChannel<CheckInReminder> {
  constructor(
    @InjectRepository(LifeCheckInReminder)
    private readonly reminderRepository: Repository<LifeCheckInReminder>,
    private readonly delivery: PushDeliveryService,
    private readonly devices: PushDevicesService,
  ) {}

  async isReady(userId: number): Promise<boolean> {
    if (!this.delivery.isConfigured()) return false;
    const reminder = await this.reminderRepository.findOne({ where: { userId }, select: { userId: true, push: true } });
    return Boolean(reminder?.push) && (await this.devices.hasDevices(userId));
  }

  async send(reminder: CheckInReminder, due: DueOptInEmail, context: OptInDeliveryContext): Promise<boolean> {
    const delivered = await this.delivery.sendToUser(due.userId, buildCheckInReminderPush(reminder, context), {
      ttl: secondsLeftInDay(new Date(), due.timeZone),
      topic: 'life-check-in',
    });
    return delivered > 0;
  }
}

/**
 * Sends the check-in reminders that are due (ADR 0029 › Links and check-ins): at most one per writer and local day, only
 * while Life tracking is on (the `lifeErp` flag and the writer's own switch) and only on a day when a period of a metric
 * the check-in asks for ends without its value; by email to the verified address of a live account when `enabled`, and
 * to the writer's devices when `push`, each on its own.
 */
@Injectable()
export class LifeCheckInReminderDeliveryService extends OptInEmailDeliveryService<CheckInReminder> {
  protected readonly table = 'life_check_in_reminders';
  protected readonly kind = 'life-check-in';
  protected readonly schedule = CHECK_IN_REMINDER_SCHEDULE;
  protected readonly label = 'Check-in reminder';
  protected readonly oneClickPath = '/api/email-unsubscribe';
  protected readonly companionDue = PUSH_DUE_SQL;

  constructor(
    dataSource: DataSource,
    private readonly checkIn: LifeCheckInService,
    private readonly featureFlags: FeatureFlagsService,
    private readonly settings: ConfigService,
    emailService: EmailService,
    nestConfigService: NestConfigService,
    protected readonly companion: LifeCheckInReminderPushChannel,
  ) {
    super(dataSource, settings, emailService, nestConfigService);
  }

  protected async collect({ userId, localDate }: DueOptInEmail): Promise<CheckInReminder | null> {
    if (!(await this.featureFlags.isEnabled('lifeErp'))) return null;
    if ((await this.settings.getConfig(userId)).lifeTracking !== 'true') return null;
    const due = await this.checkIn.dueCount(userId, localDate);
    return due > 0 ? { due } : null;
  }

  protected render(reminder: CheckInReminder, _due: DueOptInEmail, links: OptInEmailLinks): RenderedEmail {
    return buildCheckInReminderEmail({ ...links, reminder });
  }
}
