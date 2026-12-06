import { Injectable } from '@nestjs/common';
import { AppSettingsService } from '@/common/app-settings';
import { OptInEmailWorkerService } from '@/modules/opt-in-email/opt-in-email-worker.service';
import { LifeCheckInReminderDeliveryService } from './life-check-in-reminder-delivery.service';

/** Sends the due check-in reminders every minute inside the background worker process, never in API replicas. */
@Injectable()
export class LifeCheckInReminderWorkerService extends OptInEmailWorkerService {
  constructor(deliveryService: LifeCheckInReminderDeliveryService, appSettings: AppSettingsService) {
    super(deliveryService, 'check-in reminder', appSettings);
  }
}
