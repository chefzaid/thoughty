import { requestJson, type AuthFetchFunction, type ServiceResult } from './base';
import type { components } from '../../generated/openapi';

type Schemas = components['schemas'];
export type LifeGoal = Schemas['LifeGoalResponseDto'];
export type LifeGoalList = Schemas['LifeGoalListResponseDto'];
export type LifeGoalDraft = Schemas['CreateLifeGoalDto'];
export type LifeGoalChanges = Schemas['UpdateLifeGoalDto'];
type Success = Schemas['SuccessResponseDto'];

const json = (body: unknown) => ({ headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

/**
 * Life tracking's goals (`/api/life/goals`, ADR 0029 › Goals, targets and habits): an average, a total or a count of a
 * metric or a log to reach or stay within over a span. Errors are translation keys, or the API's coded reason.
 */
export const createLifeGoalService = (authFetch: AuthFetchFunction) => ({
  goals(): Promise<ServiceResult<LifeGoalList>> {
    return requestJson(authFetch('/api/life/goals'), 'lifeLoadFailed');
  },
  createGoal(draft: LifeGoalDraft): Promise<ServiceResult<LifeGoal>> {
    return requestJson(authFetch('/api/life/goals', { method: 'POST', ...json(draft) }), 'lifeSaveFailed');
  },
  updateGoal(id: number, changes: LifeGoalChanges): Promise<ServiceResult<LifeGoal>> {
    return requestJson(authFetch(`/api/life/goals/${id}`, { method: 'PATCH', ...json(changes) }), 'lifeSaveFailed');
  },
  deleteGoal(id: number): Promise<ServiceResult<Success>> {
    return requestJson(authFetch(`/api/life/goals/${id}`, { method: 'DELETE' }), 'lifeDeleteFailed');
  },
});

export type LifeGoalService = ReturnType<typeof createLifeGoalService>;
