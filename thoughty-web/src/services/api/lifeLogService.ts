import { requestJson, type AuthFetchFunction, type ServiceResult } from './base';
import type { components } from '../../generated/openapi';

type Schemas = components['schemas'];
export type LifeLog = Schemas['LifeLogResponseDto'];
export type LifeLogList = Schemas['LifeLogListResponseDto'];
export type LifeLogDraft = Schemas['CreateLifeLogDto'];
export type LifeLogChanges = Schemas['UpdateLifeLogDto'];
export type LifeLogField = Schemas['LifeLogFieldResponseDto'];
export type LifeLogFieldDraft = Schemas['CreateLifeLogFieldDto'];
export type LifeLogFieldChanges = Schemas['UpdateLifeLogFieldDto'];
export type LifeLogItem = Schemas['LifeLogItemResponseDto'];
export type LifeLogItemList = Schemas['LifeLogItemListResponseDto'];
export type LifeLogItemDraft = Schemas['CreateLifeLogItemDto'];
export type LifeLogItemChanges = Schemas['UpdateLifeLogItemDto'];
export type LifeLogItemValue = Schemas['LifeLogItemValueDto'];
/** One field's value as sent: a number or a choice's key, words or a link, or a day; none of them clears it. */
export type LifeLogItemValueInput = Schemas['LifeLogItemValueInputDto'];
export type LifeLogItemStatus = LifeLogItem['status'];
/** How often a log item comes back: every week, month or year. */
export type LifeLogRepeat = NonNullable<LifeLogItem['repeatEvery']>;
export type LifeLogFieldType = LifeLogField['type'];
type Success = Schemas['SuccessResponseDto'];

const json = (body: unknown) => ({ headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

/**
 * Life tracking's logs (`/api/life`, ADR 0029 › Logs): an area's logs, the fields their items fill, and the items.
 * Errors are translation keys, or the API's coded reason.
 */
export const createLifeLogService = (authFetch: AuthFetchFunction) => ({
  logs(areaId: number): Promise<ServiceResult<LifeLogList>> {
    return requestJson(authFetch(`/api/life/areas/${areaId}/logs`), 'lifeLoadFailed');
  },
  createLog(areaId: number, draft: LifeLogDraft): Promise<ServiceResult<LifeLog>> {
    return requestJson(authFetch(`/api/life/areas/${areaId}/logs`, { method: 'POST', ...json(draft) }), 'lifeSaveFailed');
  },
  updateLog(id: number, changes: LifeLogChanges): Promise<ServiceResult<LifeLog>> {
    return requestJson(authFetch(`/api/life/logs/${id}`, { method: 'PATCH', ...json(changes) }), 'lifeSaveFailed');
  },
  deleteLog(id: number): Promise<ServiceResult<Success>> {
    return requestJson(authFetch(`/api/life/logs/${id}`, { method: 'DELETE' }), 'lifeDeleteFailed');
  },
  createField(logId: number, draft: LifeLogFieldDraft): Promise<ServiceResult<LifeLogField>> {
    return requestJson(authFetch(`/api/life/logs/${logId}/fields`, { method: 'POST', ...json(draft) }), 'lifeSaveFailed');
  },
  updateField(id: number, changes: LifeLogFieldChanges): Promise<ServiceResult<LifeLogField>> {
    return requestJson(authFetch(`/api/life/log-fields/${id}`, { method: 'PATCH', ...json(changes) }), 'lifeSaveFailed');
  },
  deleteField(id: number): Promise<ServiceResult<Success>> {
    return requestJson(authFetch(`/api/life/log-fields/${id}`, { method: 'DELETE' }), 'lifeDeleteFailed');
  },
  items(logId: number): Promise<ServiceResult<LifeLogItemList>> {
    return requestJson(authFetch(`/api/life/logs/${logId}/items`), 'lifeLoadFailed');
  },
  createItem(logId: number, draft: LifeLogItemDraft): Promise<ServiceResult<LifeLogItem>> {
    return requestJson(authFetch(`/api/life/logs/${logId}/items`, { method: 'POST', ...json(draft) }), 'lifeSaveFailed');
  },
  updateItem(id: number, changes: LifeLogItemChanges): Promise<ServiceResult<LifeLogItem>> {
    return requestJson(authFetch(`/api/life/log-items/${id}`, { method: 'PATCH', ...json(changes) }), 'lifeSaveFailed');
  },
  deleteItem(id: number): Promise<ServiceResult<Success>> {
    return requestJson(authFetch(`/api/life/log-items/${id}`, { method: 'DELETE' }), 'lifeDeleteFailed');
  },
});

export type LifeLogService = ReturnType<typeof createLifeLogService>;
