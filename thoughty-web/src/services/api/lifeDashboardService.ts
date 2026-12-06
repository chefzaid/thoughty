import { requestJson, type AuthFetchFunction, type ServiceResult } from './base';
import type { components } from '../../generated/openapi';

type Schemas = components['schemas'];
export type LifeDashboard = Schemas['LifeDashboardResponseDto'];
export type LifeDashboardList = Schemas['LifeDashboardListResponseDto'];
export type LifeWidget = Schemas['LifeWidgetResponseDto'];
export type LifeWidgetDraft = Schemas['CreateLifeWidgetDto'];
export type LifeWidgetChanges = Schemas['UpdateLifeWidgetDto'];
export type LifeWidgetKind = LifeWidget['kind'];
export type LifeWidgetChart = NonNullable<LifeWidget['chart']>;
export type LifeWidgetSpan = NonNullable<LifeWidget['span']>;
type Success = Schemas['SuccessResponseDto'];

const json = (body: unknown) => ({ headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

/**
 * Life tracking's dashboards and their widgets (`/api/life/dashboards`, `/api/life/widgets`, ADR 0029 › Area scores and
 * dashboards). Errors are translation keys, or the API's coded reason.
 */
export const createLifeDashboardService = (authFetch: AuthFetchFunction) => ({
  dashboards(): Promise<ServiceResult<LifeDashboardList>> {
    return requestJson(authFetch('/api/life/dashboards'), 'lifeLoadFailed');
  },
  createDashboard(name: string, widgets: LifeWidgetDraft[] = []): Promise<ServiceResult<LifeDashboard>> {
    return requestJson(authFetch('/api/life/dashboards', { method: 'POST', ...json({ name, widgets }) }), 'lifeSaveFailed');
  },
  renameDashboard(id: number, name: string): Promise<ServiceResult<LifeDashboard>> {
    return requestJson(authFetch(`/api/life/dashboards/${id}`, { method: 'PATCH', ...json({ name }) }), 'lifeSaveFailed');
  },
  deleteDashboard(id: number): Promise<ServiceResult<Success>> {
    return requestJson(authFetch(`/api/life/dashboards/${id}`, { method: 'DELETE' }), 'lifeDeleteFailed');
  },
  reorderDashboards(ids: number[]): Promise<ServiceResult<LifeDashboardList>> {
    return requestJson(authFetch('/api/life/dashboards/order', { method: 'PUT', ...json({ ids }) }), 'lifeReorderFailed');
  },
  addWidget(dashboardId: number, draft: LifeWidgetDraft): Promise<ServiceResult<LifeWidget>> {
    return requestJson(authFetch(`/api/life/dashboards/${dashboardId}/widgets`, { method: 'POST', ...json(draft) }), 'lifeSaveFailed');
  },
  updateWidget(id: number, changes: LifeWidgetChanges): Promise<ServiceResult<LifeWidget>> {
    return requestJson(authFetch(`/api/life/widgets/${id}`, { method: 'PATCH', ...json(changes) }), 'lifeSaveFailed');
  },
  deleteWidget(id: number): Promise<ServiceResult<Success>> {
    return requestJson(authFetch(`/api/life/widgets/${id}`, { method: 'DELETE' }), 'lifeDeleteFailed');
  },
  reorderWidgets(dashboardId: number, ids: number[]): Promise<ServiceResult<LifeDashboard>> {
    return requestJson(authFetch(`/api/life/dashboards/${dashboardId}/widgets/order`, { method: 'PUT', ...json({ ids }) }), 'lifeReorderFailed');
  },
});

export type LifeDashboardService = ReturnType<typeof createLifeDashboardService>;
