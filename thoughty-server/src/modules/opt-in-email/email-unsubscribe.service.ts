import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService as NestConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { apiError } from '@/common/errors';
import {
  DiaryWritingReminder,
  LifeCheckInReminder,
  MonthlyRecapEmail,
  OnThisDayEmail,
  type OptInEmailSetting,
  WritingReminderEmail,
  YearReviewEmail,
} from '@/database/entities';
import { getUnsubscribeSecret } from '@/modules/auth/auth-secrets';
import type { EmailUnsubscribeResultDto } from './dto';
import { verifyEmailUnsubscribeToken } from './email-unsubscribe-token';
import type { OptInEmailKind } from './opt-in-email-kind';

/** Turning off whichever opt-in email a signed unsubscribe link names, without signing in. */
@Injectable()
export class EmailUnsubscribeService {
  private readonly unsubscribeSecret: string;
  private readonly settings: Record<OptInEmailKind, Repository<OptInEmailSetting>>;

  constructor(
    @InjectRepository(OnThisDayEmail)
    onThisDayRepository: Repository<OnThisDayEmail>,
    @InjectRepository(MonthlyRecapEmail)
    monthlyRecapRepository: Repository<MonthlyRecapEmail>,
    @InjectRepository(WritingReminderEmail)
    writingReminderRepository: Repository<WritingReminderEmail>,
    nestConfigService: NestConfigService,
    @InjectRepository(DiaryWritingReminder)
    private readonly diaryReminderRepository: Repository<DiaryWritingReminder>,
    @InjectRepository(YearReviewEmail)
    yearReviewRepository: Repository<YearReviewEmail>,
    @InjectRepository(LifeCheckInReminder)
    lifeCheckInRepository: Repository<LifeCheckInReminder>,
  ) {
    this.unsubscribeSecret = getUnsubscribeSecret(nestConfigService);
    this.settings = {
      'on-this-day': onThisDayRepository,
      'monthly-recap': monthlyRecapRepository,
      'writing-reminder': writingReminderRepository,
      'year-review': yearReviewRepository,
      'life-check-in': lifeCheckInRepository,
    };
  }

  /**
   * Turns the token's email off for its writer and says which email it was; a writing reminder's link
   * also stops the diaries' own reminders, which share it. A check-in reminder's link stops its email only: its
   * notifications are the writer's devices' to turn off. Repeating it, or a token for an account that
   * is gone, changes nothing; a token that was not signed here is refused.
   */
  async unsubscribe(token: string): Promise<EmailUnsubscribeResultDto> {
    const verified = verifyEmailUnsubscribeToken(token, this.unsubscribeSecret);
    if (!verified) {
      throw apiError(BadRequestException, 'EMAIL_UNSUBSCRIBE_INVALID');
    }
    await this.settings[verified.kind].update({ userId: verified.userId, enabled: true }, { enabled: false });
    if (verified.kind === 'writing-reminder') {
      await this.diaryReminderRepository.update({ userId: verified.userId, enabled: true }, { enabled: false });
    }
    return { success: true, kind: verified.kind };
  }
}
