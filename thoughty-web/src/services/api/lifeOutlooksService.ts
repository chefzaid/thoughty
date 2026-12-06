import { requestJson, type AuthFetchFunction, type ServiceResult } from './base';
import type { components } from '../../generated/openapi';

type Schemas = components['schemas'];
export type LifeOutlook = Schemas['LifeOutlookResponseDto'];
export type LifeOutlookList = Schemas['LifeOutlookListResponseDto'];
export type LifeOutlookDraft = Schemas['SetLifeOutlookDto'];
type SetResult = Schemas['LifeOutlookSetResponseDto'];

/**
 * The writer's year outlooks (`/api/life/outlooks`, ADR 0029 › The year's outlook and intentions): each year's hope and
 * intentions, per area and for the life as a whole. Errors are translation keys, or the API's coded reason.
 */
export const createLifeOutlooksService = (authFetch: AuthFetchFunction) => ({
  outlooks(): Promise<ServiceResult<LifeOutlookList>> {
    return requestJson(authFetch('/api/life/outlooks'), 'lifeLoadFailed');
  },
  set(year: number, draft: LifeOutlookDraft): Promise<ServiceResult<SetResult>> {
    return requestJson(
      authFetch(`/api/life/outlooks/${year}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(draft) }),
      'lifeSaveFailed',
    );
  },
});
