import { Injectable } from '@nestjs/common';
import { AppSettingsService } from '@/common/app-settings';
import { PeriodicWorkerService } from '@/common/worker';
import { MemoirDeliveryService } from './memoir-delivery.service';

const DELIVERY_SCAN_INTERVAL_MS = 60_000;

/** Runs weekly memoir deliveries inside the background worker process, never in API replicas, nor during maintenance. */
@Injectable()
export class MemoirDeliveryWorkerService extends PeriodicWorkerService {
  constructor(
    private readonly memoirDeliveryService: MemoirDeliveryService,
    appSettings: AppSettingsService,
  ) {
    super(appSettings, DELIVERY_SCAN_INTERVAL_MS);
  }

  protected startMessage(): string {
    return 'Starting weekly memoir delivery';
  }

  protected failureMessage(): string {
    return 'Failed to deliver weekly memoir questions';
  }

  protected async runOnce(): Promise<void> {
    await this.memoirDeliveryService.deliverDueQuestions();
  }
}
