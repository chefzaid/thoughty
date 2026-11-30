import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Like, type Repository } from 'typeorm';
import { AppSetting } from '@/database/entities';
import { environmentModel, isAiTask, type AiTask } from './ai-tasks';

/** The key of a task's admin override in `app_settings`. */
export const AI_MODEL_SETTING_PREFIX = 'ai.model.';
export const aiModelSettingKey = (task: AiTask): string => `${AI_MODEL_SETTING_PREFIX}${task}`;

/**
 * How long a replica keeps the overrides it read: an admin's change reaches every replica within this, with no
 * message between them (the replica the admin used drops its copy at once).
 */
export const AI_MODEL_CACHE_TTL_MS = 30_000;
/** After a failed read, how long the replica keeps what it knew before trying again. */
export const AI_MODEL_CACHE_RETRY_MS = 5_000;

export type AiModelOverrides = ReadonlyMap<AiTask, string>;

/** The overrides among `app_settings` rows: one per task, keys of no known task left out. */
export function readModelOverrides(rows: readonly Pick<AppSetting, 'key' | 'value'>[]): AiModelOverrides {
  const overrides = new Map<AiTask, string>();
  for (const { key, value } of rows) {
    const task = key.slice(AI_MODEL_SETTING_PREFIX.length);
    if (key.startsWith(AI_MODEL_SETTING_PREFIX) && isAiTask(task) && value.trim()) {
      overrides.set(task, value.trim());
    }
  }
  return overrides;
}

/**
 * The deployment's model for each AI task: the admin's override (Admin › AI models), else the environment's
 * (`OPENROUTER_*_MODEL`), else the built-in one. A writer's own choice for a task, where they may make one, comes
 * before it (`resolveAiModel`).
 *
 * The overrides are read once per {@link AI_MODEL_CACHE_TTL_MS} per replica, by the first call after the copy
 * expires (calls meanwhile wait for that one read). A time-to-live rather than the real-time `NOTIFY`: the worker
 * process reads models too and keeps no listening connection, and a change of model can wait half a minute.
 */
@Injectable()
export class AiModelDefaultsService {
  private readonly logger = new Logger(AiModelDefaultsService.name);
  private cache: { overrides: AiModelOverrides; expiresAt: number } | null = null;
  private loading: Promise<AiModelOverrides> | null = null;

  constructor(
    @InjectRepository(AppSetting)
    private readonly settings: Pick<Repository<AppSetting>, 'find'>,
  ) {}

  /** The model the task uses for a writer who chose none. */
  async modelFor(task: AiTask): Promise<string> {
    return (await this.overrides()).get(task) ?? environmentModel(task).model;
  }

  /** The overrides as this replica knows them, read again once expired. */
  overrides(): Promise<AiModelOverrides> {
    if (this.cache && this.cache.expiresAt > Date.now()) return Promise.resolve(this.cache.overrides);
    this.loading ??= this.load().finally(() => {
      this.loading = null;
    });
    return this.loading;
  }

  /** Forgets this replica's copy, after an admin changed an override through it. */
  invalidate(): void {
    this.cache = null;
  }

  private async load(): Promise<AiModelOverrides> {
    try {
      const overrides = readModelOverrides(
        await this.settings.find({ where: { key: Like(`${AI_MODEL_SETTING_PREFIX}%`) } }),
      );
      this.cache = { overrides, expiresAt: Date.now() + AI_MODEL_CACHE_TTL_MS };
      return overrides;
    } catch (error) {
      // Keep serving what was known (the environment's models before the first read), and try again soon
      this.logger.warn(`Could not read the AI model overrides: ${error instanceof Error ? error.message : 'unknown error'}`);
      const overrides = this.cache?.overrides ?? new Map<AiTask, string>();
      this.cache = { overrides, expiresAt: Date.now() + AI_MODEL_CACHE_RETRY_MS };
      return overrides;
    }
  }
}
