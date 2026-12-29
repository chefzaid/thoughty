import { useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuthenticatedService } from '../../hooks/useAuthenticatedService';
import { createLifeOutlooksService, type LifeOutlookDraft } from '../../services/api';
import { lifeLoaded, type LifeOutcome } from './lifeQueryUtils';

export const LIFE_OUTLOOKS_KEY = ['life', 'outlooks'] as const;

/** The writer's year outlooks, every year's, read once for the pages that show them. */
export function useLifeOutlooks(enabled = true) {
  const service = useAuthenticatedService(createLifeOutlooksService);
  return useQuery({
    queryKey: LIFE_OUTLOOKS_KEY,
    queryFn: async () => lifeLoaded(await service.outlooks()),
    enabled,
  });
}

/** Writes outlooks of a year one after the other, then reads them again; resolves to null once done, or to why not. */
export function useSaveLifeOutlooks() {
  const service = useAuthenticatedService(createLifeOutlooksService);
  const queryClient = useQueryClient();
  return useCallback(async (year: number, drafts: readonly LifeOutlookDraft[]): LifeOutcome => {
    let problem: string | null = null;
    for (const draft of drafts) {
      const result = await service.set(year, draft);
      if (!result.data) {
        problem = result.error ?? 'lifeSaveFailed';
        break;
      }
    }
    await queryClient.invalidateQueries({ queryKey: LIFE_OUTLOOKS_KEY });
    return problem;
  }, [queryClient, service]);
}
