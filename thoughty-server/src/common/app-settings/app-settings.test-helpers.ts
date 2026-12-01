import type { AppLimitKey } from './app-limits';
import { appLimitSettingKey } from './app-limits';
import { MAINTENANCE_SETTING, type StoredMaintenance } from './app-setting-values';
import { AppSettingsCacheService } from './app-settings-cache.service';
import { AppSettingsService } from './app-settings.service';

export interface AppSettingsFixture {
  /** Limits an admin set; every other one at its default. */
  limits?: Partial<Record<AppLimitKey, number>>;
  /** Read-only maintenance on, with this message (null for the app's own words). */
  maintenance?: Pick<StoredMaintenance, 'message'>;
  /** Any other stored setting, by key. */
  values?: Record<string, string>;
}

/** A real `AppSettingsService` over a settings table holding the given values (none by default: every default). */
export function appSettingsWith({ limits = {}, maintenance, values = {} }: AppSettingsFixture = {}): AppSettingsService {
  const rows = [
    ...Object.entries(limits).map(([key, value]) => ({ key: appLimitSettingKey(key as AppLimitKey), value: String(value) })),
    ...(maintenance ? [{ key: MAINTENANCE_SETTING, value: JSON.stringify({ ...maintenance, since: '2026-12-01T09:00:00.000Z' }) }] : []),
    ...Object.entries(values).map(([key, value]) => ({ key, value })),
  ];
  return new AppSettingsService(new AppSettingsCacheService({ find: () => Promise.resolve(rows) } as never));
}
