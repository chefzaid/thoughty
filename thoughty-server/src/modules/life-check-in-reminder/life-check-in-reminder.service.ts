import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { canReceiveEmail } from '@/common/utils/placeholder-email.util';
import { LifeCheckInReminder, User } from '@/database/entities';
import { EmailService } from '@/modules/auth/services/email.service';
import { PushDeliveryService, PushDevicesService } from '@/modules/push-notifications';
import { WritersCalendarService } from '@/modules/writers-calendar';
import type { LifeCheckInReminderDto, UpdateLifeCheckInReminderDto } from './dto';
import { CHECK_IN_REMINDER_SCHEDULE } from './life-check-in-reminder-schedule';

/**
 * The writer's check-in reminder setting (ADR 0029 › Links and check-ins); off until they turn it on. Its hour is read
 * in the writer's time zone (ADR 0030), which a change in Profile or on the device moves it to.
 */
@Injectable()
export class LifeCheckInReminderService {
  constructor(
    @InjectRepository(LifeCheckInReminder)
    private readonly reminderRepository: Repository<LifeCheckInReminder>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly emailService: EmailService,
    private readonly pushDelivery: PushDeliveryService,
    private readonly pushDevices: PushDevicesService,
    private readonly calendar: WritersCalendarService,
  ) {}

  async get(userId: number): Promise<LifeCheckInReminderDto> {
    const [reminder, user, hasDevices, { timeZone }] = await Promise.all([
      this.reminderRepository.findOne({ where: { userId } }),
      this.userRepository.findOne({ where: { id: userId }, select: { id: true, email: true, emailVerified: true } }),
      this.pushDevices.hasDevices(userId),
      this.calendar.effective(userId),
    ]);
    const on = Boolean(reminder?.enabled || reminder?.push);
    return {
      enabled: reminder?.enabled ?? false,
      push: reminder?.push ?? false,
      deliveryHour: reminder?.deliveryHour ?? CHECK_IN_REMINDER_SCHEDULE.defaultHour,
      timeZone,
      nextSendAt: on && reminder ? reminder.nextSendAt.toISOString() : null,
      emailAvailable: canReceiveEmail(user?.email, user?.emailVerified) && this.emailService.isConfigured(),
      pushAvailable: this.pushDelivery.isConfigured() && hasDevices,
    };
  }

  /** Saves the whole setting; the reminder is next looked at the next time the chosen hour comes round. */
  async update(userId: number, dto: UpdateLifeCheckInReminderDto): Promise<LifeCheckInReminderDto> {
    const { timeZone } = await this.calendar.effective(userId);
    await this.reminderRepository.upsert(
      {
        userId,
        enabled: dto.enabled,
        push: dto.push,
        deliveryHour: dto.deliveryHour,
        timeZone,
        diaryId: null,
        nextSendAt: CHECK_IN_REMINDER_SCHEDULE.next(new Date(), dto.deliveryHour, timeZone),
      },
      ['userId'],
    );
    return this.get(userId);
  }
}
