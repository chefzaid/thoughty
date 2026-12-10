import { requestJson, type AuthFetchFunction, type ServiceResult } from './base';
import type { components } from '../../generated/openapi';

export type LifeOnThisDay = components['schemas']['LifeOnThisDayResponseDto'];
export type LifeOnThisDayItem = components['schemas']['LifeOnThisDayItemDto'];

/** Life tracking's on this day (ADR 0029): the log items of this month and day in earlier years, for Highlights. */
export const createLifeOnThisDayService = (authFetch: AuthFetchFunction) => ({
  items(today: string): Promise<ServiceResult<LifeOnThisDay>> {
    return requestJson(authFetch(`/api/life/on-this-day?${new URLSearchParams({ today }).toString()}`), 'lifeLoadFailed');
  },
});
