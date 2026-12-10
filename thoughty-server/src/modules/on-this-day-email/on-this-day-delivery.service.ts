import { Injectable } from '@nestjs/common';
import { ConfigService as NestConfigService } from '@nestjs/config';
import { DataSource } from 'typeorm';
import { EmailService, type RenderedEmail } from '@/modules/auth/services/email.service';
import { ConfigService } from '@/modules/config';
import { FeatureFlagsService } from '@/common/feature-flags';
import { EntriesQueryService, type OnThisDayEntry } from '@/modules/entries';
import { LifeOnThisDayService } from '@/modules/life/life-on-this-day.service';
import type { LifeOnThisDayItem } from '@/modules/life/life-on-this-day';
import {
  type DueOptInEmail,
  OptInEmailDeliveryService,
  type OptInEmailLinks,
} from '@/modules/opt-in-email/opt-in-email-delivery.service';
import { buildOnThisDayEmail } from './on-this-day-email-content';
import { ON_THIS_DAY_SCHEDULE } from './on-this-day-schedule';

/** What an "On this day" email tells: the past years' entries, and their log items while Life tracking is on. */
export interface OnThisDayContent {
  entries: OnThisDayEntry[];
  lifeItems: LifeOnThisDayItem[];
}

/**
 * Sends the opt-in "On this day" emails that are due: at most one per writer and local day, only on
 * days with entries or (while Life tracking is on) log items from earlier years, only to the verified
 * address of a live account.
 */
@Injectable()
export class OnThisDayDeliveryService extends OptInEmailDeliveryService<OnThisDayContent> {
  protected readonly table = 'on_this_day_emails';
  protected readonly kind = 'on-this-day';
  protected readonly schedule = ON_THIS_DAY_SCHEDULE;
  protected readonly label = 'On this day';
  protected readonly oneClickPath = '/api/on-this-day-email/unsubscribe';

  constructor(
    dataSource: DataSource,
    private readonly entriesQueryService: EntriesQueryService,
    private readonly lifeOnThisDay: LifeOnThisDayService,
    private readonly featureFlags: FeatureFlagsService,
    private readonly settings: ConfigService,
    emailService: EmailService,
    nestConfigService: NestConfigService,
  ) {
    super(dataSource, settings, emailService, nestConfigService);
  }

  /** The past years' entries for the writer's local day and their log items while Life tracking is on; none without either. */
  protected async collect({ userId, localDate, diaryId }: DueOptInEmail): Promise<OnThisDayContent | null> {
    const [year, month, day] = localDate.split('-').map(Number);
    const entries = await this.entriesQueryService.findOnThisDay(userId, { year, month, day, diaryId });
    const lifeItems = (await this.lifeTracking(userId)) ? (await this.lifeOnThisDay.items(userId, localDate)).items : [];
    return entries.length > 0 || lifeItems.length > 0 ? { entries, lifeItems } : null;
  }

  /** Life tracking is on: the `lifeErp` flag and the writer's own switch. */
  private async lifeTracking(userId: number): Promise<boolean> {
    return (await this.featureFlags.isEnabled('lifeErp')) && (await this.settings.getConfig(userId)).lifeTracking === 'true';
  }

  protected render(content: OnThisDayContent, { localDate }: DueOptInEmail, links: OptInEmailLinks): RenderedEmail {
    return buildOnThisDayEmail({ ...links, localDate, ...content });
  }
}
