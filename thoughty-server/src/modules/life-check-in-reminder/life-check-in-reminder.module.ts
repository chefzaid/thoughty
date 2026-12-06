import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LifeCheckInReminder, User } from '@/database/entities';
import { AuthModule } from '@/modules/auth';
import { UserConfigModule } from '@/modules/config';
import { LifeModule } from '@/modules/life';
import { PushNotificationsModule } from '@/modules/push-notifications';
import { LifeCheckInReminderController } from './life-check-in-reminder.controller';
import { LifeCheckInReminderDeliveryService, LifeCheckInReminderPushChannel } from './life-check-in-reminder-delivery.service';
import { LifeCheckInReminderService } from './life-check-in-reminder.service';
import { LifeCheckInReminderWorkerService } from './life-check-in-reminder-worker.service';
import { WritersCalendarModule } from '@/modules/writers-calendar';

/** The Life tracking check-in reminder (ADR 0029 › Links and check-ins): its setting, and its email and notifications. */
@Module({
  imports: [TypeOrmModule.forFeature([LifeCheckInReminder, User]), AuthModule, UserConfigModule, WritersCalendarModule, LifeModule, PushNotificationsModule],
  controllers: [LifeCheckInReminderController],
  providers: [LifeCheckInReminderService, LifeCheckInReminderDeliveryService, LifeCheckInReminderPushChannel, LifeCheckInReminderWorkerService],
  exports: [LifeCheckInReminderWorkerService],
})
export class LifeCheckInReminderModule {}
