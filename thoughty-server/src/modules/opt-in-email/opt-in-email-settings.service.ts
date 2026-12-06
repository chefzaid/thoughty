import { NotFoundException } from '@nestjs/common';
import type { Repository } from 'typeorm';
import { apiError } from '@/common/errors';
import { canReceiveEmail } from '@/common/utils/placeholder-email.util';
import type { Diary, OptInEmailSetting, User } from '@/database/entities';
import type { EmailService } from '@/modules/auth/services/email.service';
import type { WritersCalendarService } from '@/modules/writers-calendar';
import type { OptInEmailSettingsDto, UpdateOptInEmailDto } from './dto';
import type { OptInEmailSchedule } from './opt-in-email-schedule';

/**
 * Reading and saving a writer's setting for one opt-in email; each email's service supplies its table and schedule. The
 * hour is read in the writer's time zone (ADR 0030), which a change in Profile or on the device moves the email to.
 */
export abstract class OptInEmailSettingsService {
  protected constructor(
    protected readonly settingRepository: Repository<OptInEmailSetting>,
    private readonly diaryRepository: Repository<Diary>,
    private readonly userRepository: Repository<User>,
    private readonly emailService: EmailService,
    private readonly schedule: OptInEmailSchedule,
    private readonly calendar: WritersCalendarService,
  ) {}

  async get(userId: number): Promise<OptInEmailSettingsDto> {
    const [setting, user, { timeZone }] = await Promise.all([
      this.settingRepository.findOne({ where: { userId } }),
      this.userRepository.findOne({ where: { id: userId }, select: { id: true, email: true, emailVerified: true } }),
      this.calendar.effective(userId),
    ]);

    return {
      enabled: setting?.enabled ?? false,
      deliveryHour: setting?.deliveryHour ?? this.schedule.defaultHour,
      timeZone,
      diaryId: setting?.diaryId ?? null,
      nextSendAt: setting?.enabled ? setting.nextSendAt.toISOString() : null,
      emailAvailable: canReceiveEmail(user?.email, user?.emailVerified) && this.emailService.isConfigured(),
    };
  }

  /** Saves the whole setting; the next email is due the next time the schedule comes round at the chosen hour. */
  async update(userId: number, dto: UpdateOptInEmailDto): Promise<OptInEmailSettingsDto> {
    if (dto.diaryId !== null && !(await this.diaryRepository.exists({ where: { id: dto.diaryId, userId } }))) {
      throw apiError(NotFoundException, 'DIARY_NOT_FOUND');
    }

    const { timeZone } = await this.calendar.effective(userId);
    await this.settingRepository.upsert(
      {
        userId,
        enabled: dto.enabled,
        deliveryHour: dto.deliveryHour,
        timeZone,
        diaryId: dto.diaryId,
        nextSendAt: this.schedule.next(new Date(), dto.deliveryHour, timeZone),
      },
      ['userId'],
    );
    return this.get(userId);
  }
}
