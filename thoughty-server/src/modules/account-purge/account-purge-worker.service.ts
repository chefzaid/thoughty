import { Injectable } from '@nestjs/common';
import { AppSettingsService } from '@/common/app-settings';
import { PeriodicWorkerService } from '@/common/worker';
import { AccountActivityService } from '@/modules/auth/account-activity/account-activity.service';
import { AccountPurgeService } from './account-purge.service';

const PURGE_SCAN_INTERVAL_MS = 60 * 60 * 1000;

/**
 * Purges deleted accounts past their grace period, sign-up requests whose link expired, expired sessions, and
 * account activity older than a year, inside the background worker process, never in API replicas, nor while read-only
 * maintenance is on.
 */
@Injectable()
export class AccountPurgeWorkerService extends PeriodicWorkerService {
  constructor(
    private readonly accountPurgeService: AccountPurgeService,
    private readonly accountActivity: AccountActivityService,
    appSettings: AppSettingsService,
  ) {
    super(appSettings, PURGE_SCAN_INTERVAL_MS);
  }

  protected startMessage(): string {
    return `Starting deleted account purge after ${this.accountPurgeService.purgeAfterDays} days`;
  }

  protected failureMessage(): string {
    return 'Failed to purge deleted accounts';
  }

  /** Removes what has expired (`what`, for the log); a failure is logged and does not hold up the account purge. */
  private async removeExpired(what: string, remove: () => Promise<number>): Promise<void> {
    try {
      const removed = await remove();
      if (removed > 0) {
        this.logger.log(`Removed ${removed} ${what}`);
      }
    } catch (error) {
      this.logger.error(`Failed to remove ${what}`, error instanceof Error ? error.stack : undefined);
    }
  }

  /** Logs only counts and user ids, never anything that identifies the person behind an account. */
  protected async runOnce(): Promise<void> {
    await this.removeExpired('expired sign-up requests', () => this.accountPurgeService.purgeExpiredSignUps());
    await this.removeExpired('expired sessions', () => this.accountPurgeService.purgeExpiredSessions());
    await this.removeExpired('account activity events older than a year', () => this.accountActivity.purgeExpired());
    const { purgedUserIds, failedUserIds } = await this.accountPurgeService.purgeExpired();
    if (purgedUserIds.length > 0) {
      this.logger.log(`Purged ${purgedUserIds.length} deleted accounts: ${purgedUserIds.join(', ')}`);
    }
    if (failedUserIds.length > 0) {
      this.logger.warn(`Could not purge ${failedUserIds.length} deleted accounts: ${failedUserIds.join(', ')}`);
    }
  }
}
