import { useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuthenticatedService } from '../../hooks/useAuthenticatedService';
import {
  createLifeLogService,
  type LifeLogChanges,
  type LifeLogDraft,
  type LifeLogFieldChanges,
  type LifeLogFieldDraft,
  type LifeLogItemChanges,
  type LifeLogItemDraft,
  type ServiceResult,
} from '../../services/api';
import type { LifeOutcome } from './useLife';

const lifeLogsKey = (areaId: number) => ['life', 'logs', areaId] as const;
const lifeLogItemsKey = (logId: number) => ['life', 'logItems', logId] as const;

function loaded<T>(result: ServiceResult<T>): T {
  if (!result.data) throw new Error(result.error ?? 'lifeLoadFailed');
  return result.data;
}

/** An area's logs in their order, archived ones included, with their fields and item counts. */
export function useLifeLogs(areaId: number) {
  const service = useAuthenticatedService(createLifeLogService);
  return useQuery({ queryKey: lifeLogsKey(areaId), queryFn: async () => loaded(await service.logs(areaId)) });
}

/** Every item of a log, the latest first; none is read until a log is chosen. */
export function useLifeLogItems(logId: number | null) {
  const service = useAuthenticatedService(createLifeLogService);
  return useQuery({
    queryKey: lifeLogItemsKey(logId ?? 0),
    queryFn: async () => loaded(await service.items(logId!)),
    enabled: logId !== null,
  });
}

/**
 * What the writer changes in an area's logs. Each change reads the area's logs again (their item counts and fields),
 * and a change to items or fields the log's items, so the page shows what the API now holds. Each resolves to null
 * once done, or to the translation key of why it was not.
 */
export function useLifeLogActions(areaId: number) {
  const service = useAuthenticatedService(createLifeLogService);
  const queryClient = useQueryClient();

  const run = useCallback(async <T,>(request: Promise<ServiceResult<T>>, fallback: string, logId?: number): LifeOutcome => {
    const result = await request;
    await queryClient.invalidateQueries({ queryKey: lifeLogsKey(areaId) });
    if (logId !== undefined) await queryClient.invalidateQueries({ queryKey: lifeLogItemsKey(logId) });
    return result.data ? null : result.error ?? fallback;
  }, [areaId, queryClient]);

  return {
    createLog: useCallback(async (draft: LifeLogDraft): Promise<{ id: number } | { error: string }> => {
      const result = await service.createLog(areaId, draft);
      await queryClient.invalidateQueries({ queryKey: lifeLogsKey(areaId) });
      return result.data ? { id: result.data.id } : { error: result.error ?? 'lifeSaveFailed' };
    }, [areaId, queryClient, service]),
    updateLog: useCallback((id: number, changes: LifeLogChanges) => run(service.updateLog(id, changes), 'lifeSaveFailed'), [run, service]),
    deleteLog: useCallback((id: number) => run(service.deleteLog(id), 'lifeDeleteFailed'), [run, service]),
    createField: useCallback((logId: number, draft: LifeLogFieldDraft) => run(service.createField(logId, draft), 'lifeSaveFailed', logId), [run, service]),
    updateField: useCallback((logId: number, id: number, changes: LifeLogFieldChanges) => run(service.updateField(id, changes), 'lifeSaveFailed', logId), [run, service]),
    deleteField: useCallback((logId: number, id: number) => run(service.deleteField(id), 'lifeDeleteFailed', logId), [run, service]),
    createItem: useCallback((logId: number, draft: LifeLogItemDraft) => run(service.createItem(logId, draft), 'lifeSaveFailed', logId), [run, service]),
    updateItem: useCallback((logId: number, id: number, changes: LifeLogItemChanges) => run(service.updateItem(id, changes), 'lifeSaveFailed', logId), [run, service]),
    deleteItem: useCallback((logId: number, id: number) => run(service.deleteItem(id), 'lifeDeleteFailed', logId), [run, service]),
  };
}

export type LifeLogActions = ReturnType<typeof useLifeLogActions>;
