import { Injectable } from '@nestjs/common';
import { AppSettingsService } from '@/common/app-settings';
import { PeriodicWorkerService } from '@/common/worker';
import { LifeLogRepeatsService } from './life-log-repeats';

const REPEAT_SCAN_INTERVAL_MS = 60 * 60 * 1000;

/**
 * Adds the copies of repeating log items as they fall due, every hour inside the background worker process, never in
 * API replicas; not while read-only maintenance is on. Runs never overlap, and shutting down waits for the current one.
 */
@Injectable()
export class LifeLogRepeatsWorkerService extends PeriodicWorkerService {
  constructor(
    private readonly repeats: LifeLogRepeatsService,
    appSettings: AppSettingsService,
  ) {
    super(appSettings, REPEAT_SCAN_INTERVAL_MS);
  }

  protected startMessage(): string {
    return 'Starting repeating log items';
  }

  protected failureMessage(): string {
    return 'Failed to add repeating log items';
  }

  protected async runOnce(): Promise<void> {
    const added = await this.repeats.fillDue();
    if (added) this.logger.log(`Added ${added} repeating log items`);
  }
}
