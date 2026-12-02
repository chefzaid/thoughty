/** How a limit counts: megabytes of one file, writers or devices, or actions per hour. */
export const APP_LIMIT_UNITS = ['megabytes', 'count', 'perHour'] as const;
export type AppLimitUnit = (typeof APP_LIMIT_UNITS)[number];

export interface AppLimitDefinition {
  /** The value with no admin override: what the deployment used before limits were editable. */
  readonly default: number;
  /** The lowest and highest value an admin may set, both included. */
  readonly min: number;
  readonly max: number;
  readonly unit: AppLimitUnit;
}

/**
 * The operator limits an admin may change in Admin › Limits, each within bounds the API enforces. A limit applies to
 * new actions only: lowering one never deletes or hides what is already there (a bigger file, a fuller group).
 *
 * - `uploadFileMb`, `uploadVideoMb`: the largest new attachment (images, audio, PDF and text; videos). The ceilings
 *   are what the upload route (`MAX_UPLOAD_BYTES`), the web server's request size and the app import's batches take.
 * - `importArchiveMb`: the largest ZIP file a Markdown archive import takes (Import › a Thoughty `.zip`); its ceiling is
 *   what the archive import routes read, the web server's request size and the ingress's archive route allow.
 * - `pushDevices`: devices with the writing reminder on, per writer.
 * - `groupMembers`, `sharedDiaryMembers`: writers in a group conversation, and in a shared diary with its invites.
 * - `diaryInvitesPerHour`, `messageRequestsPerHour`: rate limits on actions that reach another writer's bell or
 *   inbox, per account. Sign-in, password and other security rate limits are not editable.
 */
export const APP_LIMITS = {
  uploadFileMb: { default: 5, min: 1, max: 10, unit: 'megabytes' },
  uploadVideoMb: { default: 50, min: 5, max: 50, unit: 'megabytes' },
  importArchiveMb: { default: 50, min: 5, max: 50, unit: 'megabytes' },
  pushDevices: { default: 10, min: 1, max: 20, unit: 'count' },
  groupMembers: { default: 20, min: 3, max: 50, unit: 'count' },
  sharedDiaryMembers: { default: 20, min: 2, max: 50, unit: 'count' },
  diaryInvitesPerHour: { default: 20, min: 1, max: 100, unit: 'perHour' },
  messageRequestsPerHour: { default: 10, min: 1, max: 50, unit: 'perHour' },
} as const satisfies Record<string, AppLimitDefinition>;

export type AppLimitKey = keyof typeof APP_LIMITS;
export const APP_LIMIT_KEYS = Object.keys(APP_LIMITS) as AppLimitKey[];
export type AppLimitValues = Record<AppLimitKey, number>;

/** The key of a limit's admin override in `app_settings`. */
export const APP_LIMIT_SETTING_PREFIX = 'limit.';
export const appLimitSettingKey = (key: AppLimitKey): string => `${APP_LIMIT_SETTING_PREFIX}${key}`;

export const isAppLimitKey = (value: string): value is AppLimitKey => Object.hasOwn(APP_LIMITS, value);

export const MEBIBYTE = 1024 * 1024;

/**
 * The limit in effect from a stored override: an integer within the limit's bounds, else its default (a row written
 * by hand or under older bounds never takes a limit past them).
 */
export function effectiveLimit(key: AppLimitKey, stored: string | undefined): number {
  const { default: fallback, min, max } = APP_LIMITS[key];
  const value = stored === undefined ? Number.NaN : Number(stored);
  return Number.isInteger(value) && value >= min && value <= max ? value : fallback;
}

/** Every limit in effect from the deployment's settings. */
export function effectiveLimits(values: ReadonlyMap<string, string>): AppLimitValues {
  return Object.fromEntries(
    APP_LIMIT_KEYS.map((key) => [key, effectiveLimit(key, values.get(appLimitSettingKey(key)))]),
  ) as AppLimitValues;
}
