import { useCallback } from 'react';
import { useQueryClient, type QueryKey } from '@tanstack/react-query';

import { unwrapServiceResult, type ServiceResult } from '../../services/api';

/** Resolves to null once done, or to the translation key of why it was not. */
export type LifeOutcome = Promise<string | null>;

/** Unwraps a Life tracking `ServiceResult`, throwing its error key or `'lifeLoadFailed'` on failure. */
export function lifeLoaded<T>(result: ServiceResult<T>): T {
  return unwrapServiceResult(result, 'lifeLoadFailed');
}

/**
 * Runs a Life tracking mutation, invalidates the affected query key, and resolves to `null` on success or
 * the error translation key on failure.
 */
export function useLifeActionRunner(queryKey: QueryKey) {
  const queryClient = useQueryClient();
  return useCallback(
    async <T,>(request: Promise<ServiceResult<T>>, fallback: string): LifeOutcome => {
      const result = await request;
      await queryClient.invalidateQueries({ queryKey });
      return result.data ? null : result.error ?? fallback;
    },
    [queryClient, queryKey],
  );
}
