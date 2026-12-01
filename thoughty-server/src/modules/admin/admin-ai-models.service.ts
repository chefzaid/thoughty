import { ConflictException, Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { apiError } from '@/common/errors';
import { APP_SETTINGS_CACHE_TTL_MS } from '@/common/app-settings';
import { AI_MODEL_SETTING_PREFIX, aiModelSettingKey, AiModelDefaultsService } from '@/modules/ai/ai-model-defaults.service';
import { AI_TASK_WRITER_SETTINGS, AI_TASKS, environmentModel, type AiTask } from '@/modules/ai/ai-tasks';
import type { AiModelOverrideDto, AiTaskModelDto, AiTaskModelsResponseDto } from './dto';

interface OverrideRow {
  key: string;
  value: string;
  updated_at: Date;
  updated_by: string | null;
}

/** A task as the admin sees it: the model in effect for writers who chose none, and where it comes from. */
function toTaskModel(task: AiTask, override: AiModelOverrideDto | null): AiTaskModelDto {
  const environment = environmentModel(task);
  return {
    task,
    model: override?.model ?? environment.model,
    source: override ? 'override' : environment.variable ? 'environment' : 'default',
    environmentModel: environment.model,
    environmentVariable: environment.variable,
    writerChoice: AI_TASK_WRITER_SETTINGS[task] !== undefined,
    override,
  };
}

/**
 * Admin › AI models: each task's model, and an admin setting or clearing the override of one. A change and its row in
 * the admin log (`ai_model_set` or `ai_model_clear`, with the models before and after) are written in one
 * transaction; this replica forgets its copy of the overrides at once, the others within their cache's time to live.
 */
@Injectable()
export class AdminAiModelsService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly modelDefaults: AiModelDefaultsService,
  ) {}

  /** Every task, read from the database rather than the cache, so the admin sees what was just saved. */
  async list(): Promise<AiTaskModelsResponseDto> {
    const rows = (await this.dataSource.query(
      `SELECT s.key, s.value, s.updated_at, u.username AS updated_by
         FROM app_settings s LEFT JOIN users u ON u.id = s.updated_by
        WHERE s.key LIKE $1`,
      [`${AI_MODEL_SETTING_PREFIX}%`],
    )) as OverrideRow[];
    const overrides = new Map(rows.map((row) => [row.key, row]));
    return {
      tasks: AI_TASKS.map((task) => {
        const row = overrides.get(aiModelSettingKey(task));
        return toTaskModel(
          task,
          row
            ? { model: row.value, updatedAt: new Date(row.updated_at).toISOString(), updatedBy: row.updated_by }
            : null,
        );
      }),
      cacheSeconds: APP_SETTINGS_CACHE_TTL_MS / 1000,
    };
  }

  /** Sets the task's model; setting the model it already has changes and logs nothing. */
  async set(adminId: number, task: AiTask, model: string): Promise<AiTaskModelDto> {
    const key = aiModelSettingKey(task);
    await this.dataSource.transaction(async (manager) => {
      const [current] = (await manager.query(`SELECT value FROM app_settings WHERE key = $1 FOR UPDATE`, [key])) as {
        value: string;
      }[];
      if (current?.value === model) return;
      await manager.query(
        `INSERT INTO app_settings (key, value, updated_by, updated_at) VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
         ON CONFLICT (key) DO UPDATE
           SET value = EXCLUDED.value, updated_by = EXCLUDED.updated_by, updated_at = EXCLUDED.updated_at`,
        [key, model, adminId],
      );
      await manager.query(
        `INSERT INTO admin_actions (admin_id, action, task, previous_model, model) VALUES ($1, 'ai_model_set', $2, $3, $4)`,
        [adminId, task, current?.value ?? null, model],
      );
    });
    this.modelDefaults.invalidate();
    return this.describe(task);
  }

  /** Clears the task's override, back to the environment's model; `409 ADMIN_AI_MODEL_NOT_OVERRIDDEN` without one. */
  async clear(adminId: number, task: AiTask): Promise<AiTaskModelDto> {
    await this.dataSource.transaction(async (manager) => {
      const [[cleared]] = (await manager.query(`DELETE FROM app_settings WHERE key = $1 RETURNING value`, [
        aiModelSettingKey(task),
      ])) as [{ value: string }[], number];
      if (!cleared) {
        throw apiError(ConflictException, 'ADMIN_AI_MODEL_NOT_OVERRIDDEN');
      }
      await manager.query(
        `INSERT INTO admin_actions (admin_id, action, task, previous_model) VALUES ($1, 'ai_model_clear', $2, $3)`,
        [adminId, task, cleared.value],
      );
    });
    this.modelDefaults.invalidate();
    return this.describe(task);
  }

  private async describe(task: AiTask): Promise<AiTaskModelDto> {
    const { tasks } = await this.list();
    return tasks.find((candidate) => candidate.task === task) as AiTaskModelDto;
  }
}
