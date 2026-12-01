import { AppSettingsCacheService } from '@/common/app-settings/app-settings-cache.service';
import { AiModelDefaultsService } from './ai-model-defaults.service';
import type { AiTask } from './ai-tasks';

/**
 * A real `AiModelDefaultsService` over a settings table holding `overrides` (none by default), so a task runs with
 * the environment's model unless the spec overrides it.
 */
export function modelDefaultsWith(overrides: Partial<Record<AiTask, string>> = {}): AiModelDefaultsService {
  const rows = Object.entries(overrides).map(([task, value]) => ({ key: `ai.model.${task}`, value }));
  return new AiModelDefaultsService(new AppSettingsCacheService({ find: () => Promise.resolve(rows) } as never));
}
