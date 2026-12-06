import { useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuthenticatedService } from '../../hooks/useAuthenticatedService';
import { createLifeEventsService, type LifeEventMark, type ServiceResult } from '../../services/api';
import type { LifeOutcome } from './useLife';

export const LIFE_EVENTS_KEY = ['life', 'events'] as const;

function loaded<T>(result: ServiceResult<T>): T {
  if (!result.data) throw new Error(result.error ?? 'lifeLoadFailed');
  return result.data;
}

/** The writer's life events, the earliest first, read once for every page that shows them. */
export function useLifeEvents(enabled = true) {
  const service = useAuthenticatedService(createLifeEventsService);
  return useQuery({ queryKey: LIFE_EVENTS_KEY, queryFn: async () => loaded(await service.events()), enabled });
}

/** Marks an entry as a life event, changes its mark or takes it off; each resolves to null once done, or to why not, and the events are read again. */
export function useLifeEventActions() {
  const service = useAuthenticatedService(createLifeEventsService);
  const queryClient = useQueryClient();
  const run = useCallback(async <T,>(request: Promise<ServiceResult<T>>): LifeOutcome => {
    const result = await request;
    await queryClient.invalidateQueries({ queryKey: LIFE_EVENTS_KEY });
    return result.data ? null : result.error ?? 'lifeSaveFailed';
  }, [queryClient]);
  return {
    mark: useCallback((entryId: number, mark: LifeEventMark) => run(service.mark(entryId, mark)), [run, service]),
    unmark: useCallback((entryId: number) => run(service.unmark(entryId)), [run, service]),
  };
}
