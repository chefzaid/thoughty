import { Injectable } from '@nestjs/common';
import { AppSettingsService } from '@/common/app-settings';
import { PeriodicWorkerService } from '@/common/worker';
import { ModerationQueueService } from './moderation-queue.service';

/** How often the worker pre-checks new reports and hides entries whose deadline passed. */
export const MODERATION_SCAN_INTERVAL_MS = 60 * 1000;

/** Runs the moderation queue inside the background worker process, never in API replicas, nor during maintenance. */
@Injectable()
export class ModerationWorkerService extends PeriodicWorkerService {
  constructor(
    private readonly queue: ModerationQueueService,
    appSettings: AppSettingsService,
  ) {
    super(appSettings, MODERATION_SCAN_INTERVAL_MS);
  }

  protected startMessage(): string {
    return 'Starting the moderation queue';
  }

  protected failureMessage(): string {
    return 'Moderation queue run failed';
  }

  protected async runOnce(): Promise<void> {
    const checked = await this.queue.precheckPending();
    if (checked > 0) this.logger.log(`Pre-checked ${checked} reports`);
    const { hidden } = await this.queue.hideOverdue();
    if (hidden > 0) this.logger.log(`Hid ${hidden} entries still shared after their deadline`);
  }
}
