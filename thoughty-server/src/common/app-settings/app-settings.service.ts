import { Injectable } from '@nestjs/common';
import { AppSettingsCacheService } from './app-settings-cache.service';
import { appLimitSettingKey, effectiveLimit, effectiveLimits, type AppLimitKey, type AppLimitValues } from './app-limits';
import {
  ANNOUNCEMENT_SETTING,
  MAINTENANCE_SETTING,
  readAnnouncement,
  readMaintenance,
  type StoredAnnouncement,
  type StoredMaintenance,
} from './app-setting-values';

/**
 * The one place the API and the worker read the deployment's app-wide settings in effect: each limit (with its
 * default and bounds applied), read-only maintenance, and the announcement. Everything comes from the shared
 * `app_settings` cache, so an admin's change applies on every replica within its time to live (30 seconds).
 */
@Injectable()
export class AppSettingsService {
  constructor(private readonly cache: AppSettingsCacheService) {}

  /** The limit in effect: the admin's value, else its default. */
  async limit(key: AppLimitKey): Promise<number> {
    return effectiveLimit(key, await this.cache.get(appLimitSettingKey(key)));
  }

  async limits(): Promise<AppLimitValues> {
    return effectiveLimits(await this.cache.values());
  }

  /** Read-only maintenance while it is on, else null. */
  async maintenance(): Promise<StoredMaintenance | null> {
    return readMaintenance(await this.cache.get(MAINTENANCE_SETTING));
  }

  async isReadOnly(): Promise<boolean> {
    return (await this.maintenance()) !== null;
  }

  /**
   * Runs a background job unless read-only maintenance is on, answering its result, or null when it was skipped: the
   * worker pauses everything that writes (emails and pushes record that they were sent) until maintenance ends.
   */
  async whileWritable<T>(job: () => Promise<T>): Promise<T | null> {
    return (await this.isReadOnly()) ? null : job();
  }

  /** The published announcement, past its end or not; null for none. */
  async announcement(): Promise<StoredAnnouncement | null> {
    return readAnnouncement(await this.cache.get(ANNOUNCEMENT_SETTING));
  }

  /** Forgets this process's copy, after an admin changed a setting through it. */
  invalidate(): void {
    this.cache.invalidate();
  }
}
