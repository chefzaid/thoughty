import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { Repository } from 'typeorm';
import { AppSetting } from '@/database/entities';

/**
 * How long a replica keeps the deployment's settings it read (`app_settings`): an admin's change reaches every replica
 * within this, with no message between them (the replica the admin used drops its copy at once).
 */
export const APP_SETTINGS_CACHE_TTL_MS = 30_000;
/** After a failed read, how long the replica keeps what it knew before trying again. */
export const APP_SETTINGS_CACHE_RETRY_MS = 5_000;

/** Every row of `app_settings`, by key. */
export type AppSettingValues = ReadonlyMap<string, string>;

/**
 * The deployment's settings that admins change from the Admin area (each AI task's model, the announcement, read-only
 * maintenance and the limits), read once per {@link APP_SETTINGS_CACHE_TTL_MS} per process by the first call after
 * the copy expires (calls meanwhile wait for that one read). A time-to-live rather than the real-time `NOTIFY`: the
 * worker process reads these too and keeps no listening connection, and every change can wait half a minute.
 * The table holds a handful of short rows, so each read takes them all.
 */
@Injectable()
export class AppSettingsCacheService {
  private readonly logger = new Logger(AppSettingsCacheService.name);
  private cache: { values: AppSettingValues; expiresAt: number } | null = null;
  private loading: Promise<AppSettingValues> | null = null;
  private generation = 0;

  constructor(
    @InjectRepository(AppSetting)
    private readonly settings: Pick<Repository<AppSetting>, 'find'>,
  ) {}

  /** The settings as this process knows them, read again once expired. */
  values(): Promise<AppSettingValues> {
    if (this.cache && this.cache.expiresAt > Date.now()) return Promise.resolve(this.cache.values);
    if (!this.loading) {
      const generation = this.generation;
      const request = this.load(generation).finally(() => {
        if (this.loading === request) {
          this.loading = null;
        }
      });
      this.loading = request;
    }
    return this.loading;
  }

  /** One setting's value, or undefined while it is not set. */
  async get(key: string): Promise<string | undefined> {
    return (await this.values()).get(key);
  }

  /** Forgets this process's copy, after an admin changed a setting through it. */
  invalidate(): void {
    this.generation += 1;
    this.cache = null;
    this.loading = null;
  }

  private async load(generation: number): Promise<AppSettingValues> {
    try {
      const rows = await this.settings.find({ select: { key: true, value: true } });
      const values = new Map(rows.map(({ key, value }) => [key, value]));
      if (this.generation === generation) {
        this.cache = { values, expiresAt: Date.now() + APP_SETTINGS_CACHE_TTL_MS };
      }
      return values;
    } catch (error) {
      // Keep serving what was known (every default before the first read), and try again soon
      this.logger.warn(`Could not read the app settings: ${error instanceof Error ? error.message : 'unknown error'}`);
      const values = this.cache?.values ?? new Map<string, string>();
      if (this.generation === generation) {
        this.cache = { values, expiresAt: Date.now() + APP_SETTINGS_CACHE_RETRY_MS };
      }
      return values;
    }
  }
}
