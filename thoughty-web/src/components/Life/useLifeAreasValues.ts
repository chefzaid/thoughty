import { useMemo } from 'react';
import { useQueries } from '@tanstack/react-query';

import { useAuthenticatedService } from '../../hooks/useAuthenticatedService';
import { createLifeService, type LifeValue, type LifeValueList, type ServiceResult } from '../../services/api';
import { useLifeEraList } from '../LifeEras/useLifeEras';
import { withCalculatedValues } from './lifeFormulaEval';
import { lifeSources } from './lifeSources';
import { stateSpansOf } from './lifeStateSpans';
import { lifeCellKey } from './lifeValues';
import { useLifeAreas, useLifeInputs } from './useLife';

function loaded<T>(result: ServiceResult<T>): T {
  if (!result.data) throw new Error(result.error ?? 'lifeLoadFailed');
  return result.data;
}

/** The values of some areas, as their pages read them, with whether they have all been read. */
export interface LifeAreasValues {
  /** Each area's values, its formulas worked out, by cell key. */
  readonly values: ReadonlyMap<string, LifeValue>;
  readonly ready: boolean;
  readonly failed: boolean;
}

/**
 * The values of the areas `areaIds`, read as each area's page reads them (the same queries, so a value saved on a page
 * shows here at once) with their formulas worked out on the writer's day `today` (ADR 0031). The goals, the scores and
 * the dashboards read the writer's areas through it, a request per area, each answered once and kept.
 */
export function useLifeAreasValues(areaIds: readonly number[], today: string, enabled = true): LifeAreasValues {
  const life = useAuthenticatedService(createLifeService);
  const inputs = useLifeInputs();
  const areas = useLifeAreas();
  const { eras } = useLifeEraList(enabled);
  const spans = useMemo(() => stateSpansOf(eras), [eras]);
  const valueLists = useQueries({
    queries: areaIds.map((areaId) => ({
      queryKey: ['life', 'values', areaId] as const,
      queryFn: async () => loaded(await life.values(areaId)),
      enabled,
    })),
    combine: (results) => ({ lists: results.map((result) => result.data as LifeValueList | undefined), failed: results.some((result) => result.isError) }),
  });
  const values = useMemo(() => {
    const merged = new Map<string, LifeValue>();
    const metrics = inputs.data?.metrics ?? [];
    areaIds.forEach((areaId, index) => {
      const list = valueLists.lists[index];
      const area = areas.data?.areas.find((each) => each.id === areaId);
      if (!list || !area) return;
      const own = new Map(list.values.map((value) => [lifeCellKey(value.metricId, value.period), value] as const));
      const sources = lifeSources(areaId, metrics.filter((metric) => metric.areaId === areaId), inputs.data, areas.data?.areas);
      for (const [key, value] of withCalculatedValues(area, sources.metrics, own, today, sources.areas, spans)) merged.set(key, value);
    });
    return merged;
  }, [areaIds, areas.data, inputs.data, spans, today, valueLists.lists]);
  return {
    values,
    ready: inputs.isSuccess && areas.isSuccess && valueLists.lists.every(Boolean),
    failed: inputs.isError || areas.isError || valueLists.failed,
  };
}
