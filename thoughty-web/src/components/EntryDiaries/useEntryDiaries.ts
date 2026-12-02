import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import { useAuthenticatedService } from '../../hooks/useAuthenticatedService';
import { JOURNAL_ENTRY_QUERY_KEYS } from '../../hooks/useEntriesState';
import { createEntryDiariesService, type BulkEntryDiariesAction, type ServiceResult } from '../../services/api';

/**
 * Shows the writer's entries in other diaries besides their home, one entry or many (ADR 0027), then reloads the
 * journal so each card and diary view shows the change.
 */
export function useEntryDiaries() {
  const service = useAuthenticatedService(createEntryDiariesService);
  const queryClient = useQueryClient();

  const refreshAfter = useCallback(async <T,>(request: Promise<ServiceResult<T>>) => {
    const result = await request;
    if (result.data) {
      await Promise.all(JOURNAL_ENTRY_QUERY_KEYS.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
    }
    return result;
  }, [queryClient]);

  return {
    set: useCallback((entryId: number, diaryIds: number[]) => refreshAfter(service.set(entryId, diaryIds)), [refreshAfter, service]),
    bulk: useCallback(
      (ids: number[], diaryId: number, action: BulkEntryDiariesAction) => refreshAfter(service.bulk(ids, diaryId, action)),
      [refreshAfter, service],
    ),
  };
}
