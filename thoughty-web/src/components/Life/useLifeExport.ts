import { useQueries } from '@tanstack/react-query';
import { useMemo } from 'react';

import { useAuthenticatedService } from '../../hooks/useAuthenticatedService';
import { createLifeLogService, createLifeService, type LifeArea, type LifeLogItem, type LifeValue, type ServiceResult } from '../../services/api';
import type { LifeExportData } from './lifeExport';
import { useLifeInputs } from './useLife';

function loaded<T>(result: ServiceResult<T>): T {
  if (!result.data) throw new Error(result.error ?? 'lifeLoadFailed');
  return result.data;
}

/** The export's data once read, or whether it is still being read or failed. */
export interface LifeExportState {
  readonly data: LifeExportData | null;
  readonly failed: boolean;
}

/**
 * What Life tracking's export holds for `areas`: their values and their logs' items, read only while `enabled` (once
 * the writer asks for a file), through the same queries as the areas' and logs' pages, so what is already read is reused.
 */
export function useLifeExport(areas: readonly LifeArea[], enabled: boolean): LifeExportState {
  const life = useAuthenticatedService(createLifeService);
  const logService = useAuthenticatedService(createLifeLogService);
  const inputs = useLifeInputs();
  const areaIds = useMemo(() => new Set(areas.map((area) => area.id)), [areas]);
  const logs = useMemo(() => (inputs.data?.logs ?? []).filter((log) => areaIds.has(log.areaId)), [areaIds, inputs.data]);
  const values = useQueries({
    queries: areas.map((area) => ({ queryKey: ['life', 'values', area.id] as const, queryFn: async () => loaded(await life.values(area.id)), enabled })),
    combine: (results) => ({ lists: results.map((result) => result.data?.values), failed: results.some((result) => result.isError) }),
  });
  const items = useQueries({
    queries: logs.map((log) => ({ queryKey: ['life', 'logItems', log.id] as const, queryFn: async () => loaded(await logService.items(log.id)), enabled })),
    combine: (results) => ({ lists: results.map((result) => result.data?.items), failed: results.some((result) => result.isError) }),
  });
  const data = useMemo((): LifeExportData | null => {
    if (!inputs.data || !values.lists.every(Boolean) || !items.lists.every(Boolean)) return null;
    return {
      areas,
      metrics: inputs.data.metrics,
      values: values.lists.flatMap((list) => list ?? ([] as LifeValue[])),
      logs,
      items: new Map(logs.map((log, index) => [log.id, items.lists[index] ?? ([] as LifeLogItem[])] as const)),
    };
  }, [areas, inputs.data, items.lists, logs, values.lists]);
  return { data: enabled ? data : null, failed: inputs.isError || values.failed || items.failed };
}
