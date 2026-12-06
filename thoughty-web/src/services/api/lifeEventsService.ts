import { requestJson, type AuthFetchFunction, type ServiceResult } from './base';
import type { components } from '../../generated/openapi';

type Schemas = components['schemas'];
export type LifeEvent = Schemas['LifeEventResponseDto'];
export type LifeEventList = Schemas['LifeEventListResponseDto'];
export type LifeEventMark = Schemas['SetLifeEventDto'];
export type LifeEventImpact = LifeEvent['impact'];
type Success = Schemas['SuccessResponseDto'];

/**
 * The writer's life events (`/api/life/events`, ADR 0029 › Life timeline, events and state spans): journal entries
 * marked with an area and an impact. Errors are translation keys, or the API's coded reason.
 */
export const createLifeEventsService = (authFetch: AuthFetchFunction) => ({
  events(): Promise<ServiceResult<LifeEventList>> {
    return requestJson(authFetch('/api/life/events'), 'lifeLoadFailed');
  },
  mark(entryId: number, mark: LifeEventMark): Promise<ServiceResult<LifeEvent>> {
    return requestJson(
      authFetch(`/api/life/events/${entryId}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(mark) }),
      'lifeSaveFailed',
    );
  },
  unmark(entryId: number): Promise<ServiceResult<Success>> {
    return requestJson(authFetch(`/api/life/events/${entryId}`, { method: 'DELETE' }), 'lifeSaveFailed');
  },
});
