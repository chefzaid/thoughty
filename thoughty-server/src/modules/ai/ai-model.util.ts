import type { ConfigService } from '@/modules/config';
import type { AiModelDefaultsService } from './ai-model-defaults.service';
import { AI_TASK_WRITER_SETTINGS, AI_WRITER_MODEL_SETTING, type AiTask } from './ai-tasks';

/** What choosing a task's model reads: the writer's settings and the deployment's models. */
export interface AiModelServices {
  readonly configService: Pick<ConfigService, 'getDecryptedConfig'>;
  readonly modelDefaults: Pick<AiModelDefaultsService, 'modelFor'>;
}

/**
 * The model a task runs with for the writer: their model for the task, else their overall model (for the tasks a
 * writer may choose for), else the deployment's (an admin's override, else the environment's).
 */
export async function resolveAiModel(
  { configService, modelDefaults }: AiModelServices,
  userId: number,
  task: AiTask,
): Promise<string> {
  const taskSetting = AI_TASK_WRITER_SETTINGS[task];
  if (taskSetting) {
    const writerModel =
      (await configService.getDecryptedConfig(userId, taskSetting)) ||
      (await configService.getDecryptedConfig(userId, AI_WRITER_MODEL_SETTING));
    if (writerModel) return writerModel;
  }
  return modelDefaults.modelFor(task);
}
