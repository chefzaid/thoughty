import { requestJson, type AuthFetchFunction, type ServiceResult } from './base';
import type { components } from '../../generated/openapi';

type Schemas = components['schemas'];
export type LifeArea = Schemas['LifeAreaResponseDto'];
export type LifeAreaList = Schemas['LifeAreaListResponseDto'];
export type LifeAreaDraft = Schemas['CreateLifeAreaDto'];
export type LifeAreaChanges = Schemas['UpdateLifeAreaDto'];
export type LifeSubArea = Schemas['LifeSubAreaResponseDto'];
export type LifeMetric = Schemas['LifeMetricResponseDto'];
export type LifeMetricDraft = Schemas['CreateLifeMetricDto'];
export type LifeMetricChanges = Schemas['UpdateLifeMetricDto'];
export type LifeMetricLabel = Schemas['LifeMetricLabelDto'];
export type LifeAreaDetail = Schemas['LifeAreaDetailResponseDto'];
export type LifeValue = Schemas['LifeValueResponseDto'];
export type LifeValueList = Schemas['LifeValueListResponseDto'];
/** A period's value as sent: a number, or not applicable. No data is `clearValue`. */
export type LifeValueInput = Schemas['SetLifeValueDto'];
type Success = Schemas['SuccessResponseDto'];

/** A request's JSON body, with its header. */
const json = (body: unknown) => ({ headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

/**
 * Life tracking (`/api/life`, ADR 0029): the writer's areas, their sub-areas and metrics, and the values recorded for
 * each period (`YYYY-MM` for a monthly metric, `YYYY` for a yearly one). Errors are translation keys, or the API's coded reason.
 */
export const createLifeService = (authFetch: AuthFetchFunction) => {
  return {
    areas(): Promise<ServiceResult<LifeAreaList>> {
      return requestJson(authFetch('/api/life/areas'), 'lifeLoadFailed');
    },
    createArea(draft: LifeAreaDraft): Promise<ServiceResult<LifeArea>> {
      return requestJson(authFetch('/api/life/areas', { method: 'POST', ...json(draft) }), 'lifeSaveFailed');
    },
    /** Every area's id, archived ones included, in their new order. */
    reorderAreas(ids: number[]): Promise<ServiceResult<LifeAreaList>> {
      return requestJson(authFetch('/api/life/areas/order', { method: 'PUT', ...json({ ids }) }), 'lifeReorderFailed');
    },
    area(id: number): Promise<ServiceResult<LifeAreaDetail>> {
      return requestJson(authFetch(`/api/life/areas/${id}`), 'lifeLoadFailed');
    },
    updateArea(id: number, changes: LifeAreaChanges): Promise<ServiceResult<LifeArea>> {
      return requestJson(authFetch(`/api/life/areas/${id}`, { method: 'PATCH', ...json(changes) }), 'lifeSaveFailed');
    },
    deleteArea(id: number): Promise<ServiceResult<Success>> {
      return requestJson(authFetch(`/api/life/areas/${id}`, { method: 'DELETE' }), 'lifeDeleteFailed');
    },
    createSubArea(areaId: number, name: string): Promise<ServiceResult<LifeSubArea>> {
      return requestJson(authFetch(`/api/life/areas/${areaId}/sub-areas`, { method: 'POST', ...json({ name }) }), 'lifeSaveFailed');
    },
    updateSubArea(id: number, name: string): Promise<ServiceResult<LifeSubArea>> {
      return requestJson(authFetch(`/api/life/sub-areas/${id}`, { method: 'PATCH', ...json({ name }) }), 'lifeSaveFailed');
    },
    deleteSubArea(id: number): Promise<ServiceResult<Success>> {
      return requestJson(authFetch(`/api/life/sub-areas/${id}`, { method: 'DELETE' }), 'lifeDeleteFailed');
    },
    createMetric(areaId: number, draft: LifeMetricDraft): Promise<ServiceResult<LifeMetric>> {
      return requestJson(authFetch(`/api/life/areas/${areaId}/metrics`, { method: 'POST', ...json(draft) }), 'lifeSaveFailed');
    },
    /** Every metric's id of the area, archived ones included, in their new order. */
    reorderMetrics(areaId: number, ids: number[]): Promise<ServiceResult<LifeAreaDetail>> {
      return requestJson(authFetch(`/api/life/areas/${areaId}/metrics/order`, { method: 'PUT', ...json({ ids }) }), 'lifeReorderFailed');
    },
    updateMetric(id: number, changes: LifeMetricChanges): Promise<ServiceResult<LifeMetric>> {
      return requestJson(authFetch(`/api/life/metrics/${id}`, { method: 'PATCH', ...json(changes) }), 'lifeSaveFailed');
    },
    deleteMetric(id: number): Promise<ServiceResult<Success>> {
      return requestJson(authFetch(`/api/life/metrics/${id}`, { method: 'DELETE' }), 'lifeDeleteFailed');
    },
    values(areaId: number): Promise<ServiceResult<LifeValueList>> {
      return requestJson(authFetch(`/api/life/areas/${areaId}/values`), 'lifeLoadFailed');
    },
    setValue(metricId: number, period: string, value: LifeValueInput): Promise<ServiceResult<LifeValue>> {
      return requestJson(authFetch(`/api/life/metrics/${metricId}/values/${encodeURIComponent(period)}`, { method: 'PUT', ...json(value) }), 'lifeValueSaveFailed');
    },
    /** Leaves the period without data. */
    clearValue(metricId: number, period: string): Promise<ServiceResult<Success>> {
      return requestJson(authFetch(`/api/life/metrics/${metricId}/values/${encodeURIComponent(period)}`, { method: 'DELETE' }), 'lifeValueSaveFailed');
    },
  };
};

export type LifeService = ReturnType<typeof createLifeService>;
