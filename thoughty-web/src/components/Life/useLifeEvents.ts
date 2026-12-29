import { useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';

import { useAuthenticatedService } from '../../hooks/useAuthenticatedService';
import { createLifeEventsService, type LifeEventMark } from '../../services/api';
import { lifeLoaded, useLifeActionRunner } from './lifeQueryUtils';

export const LIFE_EVENTS_KEY = ['life', 'events'] as const;

/** The writer's life events, the earliest first, read once for every page that shows them. */
export function useLifeEvents(enabled = true) {
  const service = useAuthenticatedService(createLifeEventsService);
  return useQuery({ queryKey: LIFE_EVENTS_KEY, queryFn: async () => lifeLoaded(await service.events()), enabled });
}

/** Marks an entry as a life event, changes its mark or takes it off; each resolves to null once done, or to why not, and the events are read again. */
export function useLifeEventActions() {
  const service = useAuthenticatedService(createLifeEventsService);
  const run = useLifeActionRunner(LIFE_EVENTS_KEY);
  return {
    mark: useCallback((entryId: number, mark: LifeEventMark) => run(service.mark(entryId, mark), 'lifeSaveFailed'), [run, service]),
    unmark: useCallback((entryId: number) => run(service.unmark(entryId), 'lifeSaveFailed'), [run, service]),
  };
}
