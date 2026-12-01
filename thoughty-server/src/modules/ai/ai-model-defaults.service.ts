import { Injectable } from '@nestjs/common';
import { AppSettingsCacheService } from '@/common/app-settings/app-settings-cache.service';
import { environmentModel, isAiTask, type AiTask } from './ai-tasks';

/** The key of a task's admin override in `app_settings`. */
export const AI_MODEL_SETTING_PREFIX = 'ai.model.';
export const aiModelSettingKey = (task: AiTask): string => `${AI_MODEL_SETTING_PREFIX}${task}`;

export type AiModelOverrides = ReadonlyMap<AiTask, string>;

/** The overrides among the deployment's settings: one per task, keys of no known task left out. */
export function readModelOverrides(values: ReadonlyMap<string, string>): AiModelOverrides {
  const overrides = new Map<AiTask, string>();
  for (const [key, value] of values) {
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
 * before it (`resolveAiModel`). The overrides come from the app settings cache (`AppSettingsCacheService`), so a
 * change reaches every replica, and the worker, within its time to live.
 */
@Injectable()
export class AiModelDefaultsService {
  constructor(private readonly settings: AppSettingsCacheService) {}

  /** The model the task uses for a writer who chose none. */
  async modelFor(task: AiTask): Promise<string> {
    return (await this.overrides()).get(task) ?? environmentModel(task).model;
  }

  /** The overrides as this process knows them. */
  async overrides(): Promise<AiModelOverrides> {
    return readModelOverrides(await this.settings.values());
  }

  /** Forgets this process's copy, after an admin changed an override through it. */
  invalidate(): void {
    this.settings.invalidate();
  }
}
