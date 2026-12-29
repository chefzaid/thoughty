import { Injectable } from '@nestjs/common';
import { ConfigService as NestConfigService } from '@nestjs/config';
import { DataSource } from 'typeorm';
import { EmailService, type RenderedEmail } from '@/modules/auth/services/email.service';
import { ConfigService } from '@/modules/config';
import { FeatureFlagsService } from '@/common/feature-flags';
import { LifeMonthService } from '@/modules/life/life-month.service';
import {
  type DueOptInEmail,
  OptInEmailDeliveryService,
  type OptInEmailLinks,
} from '@/modules/opt-in-email/opt-in-email-delivery.service';
import { buildMonthlyRecapEmail } from './monthly-recap-email-content';
import { MONTHLY_RECAP_SCHEDULE, monthBefore } from './monthly-recap-schedule';
import { type MonthlyRecap, MonthlyRecapService } from './monthly-recap.service';

/**
 * Sends the opt-in monthly recaps that are due: on the 1st of the writer's month, about the month just
 * ended, at most once a month, only when that month has entries, a memory from an earlier year or (while Life
 * tracking is on) log items, only to the verified address of a live account.
 */
@Injectable()
export class MonthlyRecapDeliveryService extends OptInEmailDeliveryService<MonthlyRecap> {
  protected readonly table = 'monthly_recap_emails';
  protected readonly kind = 'monthly-recap';
  protected readonly schedule = MONTHLY_RECAP_SCHEDULE;
  protected readonly label = 'Monthly recap';
  protected readonly oneClickPath = '/api/email-unsubscribe';

  constructor(
    dataSource: DataSource,
    private readonly monthlyRecapService: MonthlyRecapService,
    private readonly lifeMonth: LifeMonthService,
    private readonly featureFlags: FeatureFlagsService,
    private readonly settings: ConfigService,
    emailService: EmailService,
    nestConfigService: NestConfigService,
  ) {
    super(dataSource, settings, emailService, nestConfigService);
  }

  /** The month just ended: the writing, a memory, and the logs' items and area scores while Life tracking is on. */
  protected async collect({ userId, localDate, diaryId }: DueOptInEmail): Promise<MonthlyRecap | null> {
    const month = monthBefore(localDate);
    if (!(await this.lifeTracking(userId))) {
      return this.monthlyRecapService.build(userId, month, diaryId, [], null);
    }
    const [lifeLogs, lifeScores] = await Promise.all([
      this.lifeMonth.logs(userId, month.year, month.month),
      this.lifeMonth.scores(userId, month.year, month.month),
    ]);
    return this.monthlyRecapService.build(userId, month, diaryId, lifeLogs, lifeScores.areas.length > 0 ? lifeScores : null);
  }

  /** Life tracking is on: the `lifeErp` flag and the writer's own switch. */
  private async lifeTracking(userId: number): Promise<boolean> {
    return (await this.featureFlags.isEnabled('lifeErp')) && (await this.settings.getConfig(userId)).lifeTracking === 'true';
  }

  protected render(recap: MonthlyRecap, _due: DueOptInEmail, links: OptInEmailLinks): RenderedEmail {
    return buildMonthlyRecapEmail({ ...links, recap });
  }
}
