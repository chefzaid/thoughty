import { requestJson, type AuthFetchFunction, type ServiceResult } from './base';
import type { components } from '../../generated/openapi';

type Schemas = components['schemas'];
export type AiTask = Schemas['AiTaskModelDto']['task'];
export type AiTaskModel = Schemas['AiTaskModelDto'];
export type AiTaskModels = Schemas['AiTaskModelsResponseDto'];
export type AdminAiUsage = Schemas['AdminAiUsageResponseDto'];
export type AiUsagePeriod = AdminAiUsage['days'];
export type AiUsageTotals = Schemas['AiUsageTotalsDto'];
export type AiWriter = Schemas['AiWriterDto'];
export type AiDisabledWriter = Schemas['AiDisabledWriterDto'];
export type AiDisabledWriters = Schemas['AiDisabledWritersResponseDto'];
export type AiAccessChange = Schemas['AiAccessChangeDto'];

const JSON_HEADERS = { 'Content-Type': 'application/json' };

/**
 * The Admin area's AI pages: each task's model, AI usage, and AI access per writer (the API answers `403
 * ADMIN_ONLY` to anyone but an admin). Errors are translation keys.
 */
export const createAdminService = (authFetch: AuthFetchFunction) => ({
  listModels(): Promise<ServiceResult<AiTaskModels>> {
    return requestJson(authFetch('/api/admin/ai/models'), 'adminModelsLoadError');
  },

  setModel(task: AiTask, model: string): Promise<ServiceResult<AiTaskModel>> {
    return requestJson(
      authFetch(`/api/admin/ai/models/${task}`, { method: 'PUT', headers: JSON_HEADERS, body: JSON.stringify({ model }) }),
      'adminModelSaveError',
    );
  },

  clearModel(task: AiTask): Promise<ServiceResult<AiTaskModel>> {
    return requestJson(authFetch(`/api/admin/ai/models/${task}`, { method: 'DELETE' }), 'adminModelSaveError');
  },

  usage(days: AiUsagePeriod): Promise<ServiceResult<AdminAiUsage>> {
    return requestJson(authFetch(`/api/admin/ai/usage?days=${days}`), 'adminUsageLoadError');
  },

  listDisabled(): Promise<ServiceResult<AiDisabledWriters>> {
    return requestJson(authFetch('/api/admin/ai/access'), 'adminAccessLoadError');
  },

  lookupWriter(writer: string): Promise<ServiceResult<AiWriter>> {
    return requestJson(
      authFetch(`/api/admin/ai/access/writer?${new URLSearchParams({ writer })}`),
      'adminAccessLookupError',
    );
  },

  setAccess(writerId: number, enabled: boolean, note: string): Promise<ServiceResult<AiAccessChange>> {
    return requestJson(
      authFetch(`/api/admin/ai/access/${writerId}`, {
        method: 'PUT',
        headers: JSON_HEADERS,
        body: JSON.stringify({ enabled, note }),
      }),
      'adminAccessSaveError',
    );
  },
});

export type AdminService = ReturnType<typeof createAdminService>;
