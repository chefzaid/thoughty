import { Injectable } from '@nestjs/common';
import { AppSettingsService } from '@/common/app-settings';
import { PeriodicWorkerService } from '@/common/worker';
import { RecycleBinService } from './recycle-bin.service';

const PURGE_SCAN_INTERVAL_MS = 60 * 60 * 1000;

/**
 * Empties expired recycle bin entries inside the background worker process, never in API replicas; not while
 * read-only maintenance is on.
 */
@Injectable()
export class RecycleBinPurgeWorkerService extends PeriodicWorkerService {
  constructor(
    private readonly recycleBinService: RecycleBinService,
    appSettings: AppSettingsService,
  ) {
    super(appSettings, PURGE_SCAN_INTERVAL_MS);
  }

  protected startMessage(): string {
    return 'Starting recycle bin cleanup';
  }

  protected failureMessage(): string {
    return 'Failed to empty expired recycle bin entries';
  }

  protected async runOnce(): Promise<void> {
    const purged = await this.recycleBinService.purgeExpired();
    if (purged) {
      this.logger.log(`Removed ${purged} expired entries from recycle bins`);
    }
  }
}
