import { useCallback } from 'react';
import { useQueries, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuthenticatedService } from '../../hooks/useAuthenticatedService';
import {
  createLifeService,
  type LifeAreaChanges,
  type LifeAreaDraft,
  type LifeMetric,
  type LifeMetricChanges,
  type LifeMetricDraft,
  type LifeMetricSuccessorDraft,
  type LifeScaleDraft,
  type LifeTemplateAdded,
  type LifeTemplateFile,
  type LifeTemplateApplication,
  type LifeValue,
  type LifeValueCellInput,
  type LifeValueChange,
  type LifeValueInput,
  type LifeValueList,
  type LifeValueRefusal,
  type ServiceResult,
} from '../../services/api';
import { lifeCellKey, type LifeCellValue } from './lifeValues';

export const LIFE_QUERY_KEY = ['life'] as const;
const LIFE_AREAS_KEY = ['life', 'areas'] as const;
const LIFE_SCALES_KEY = ['life', 'scales'] as const;
const LIFE_INPUTS_KEY = ['life', 'inputs'] as const;
const lifeAreaKey = (areaId: number) => ['life', 'area', areaId] as const;
const lifeValuesKey = (areaId: number) => ['life', 'values', areaId] as const;

/** Resolves to null once done, or to the translation key of why it was not. */
export type LifeOutcome = Promise<string | null>;

function loaded<T>(result: ServiceResult<T>): T {
  if (!result.data) throw new Error(result.error ?? 'lifeLoadFailed');
  return result.data;
}

/** The setup templates in the writer's language; they change only with a release, so they are read once. */
export function useLifeTemplates(language: string) {
  const service = useAuthenticatedService(createLifeService);
  return useQuery({ queryKey: ['lifeTemplates', language], queryFn: async () => loaded(await service.templates(language)), staleTime: Infinity });
}

/**
 * Applies a choice of template areas and metrics, and takes it back. Each resolves to what the API answered, or to the
 * translation key of why it could not; either way the lists are read again.
 */
export function useLifeTemplateActions() {
  const service = useAuthenticatedService(createLifeService);
  const queryClient = useQueryClient();
  const settle = useCallback(async <T,>(result: ServiceResult<T>, fallback: string) => {
    await queryClient.invalidateQueries({ queryKey: LIFE_QUERY_KEY });
    return result.data ? { data: result.data } : { error: result.error ?? fallback };
  }, [queryClient]);
  return {
    apply: useCallback(async (application: LifeTemplateApplication) => settle(await service.applyTemplate(application), 'lifeSetupFailed'), [service, settle]),
    undo: useCallback(async (added: LifeTemplateAdded) => settle(await service.undoTemplate(added), 'lifeSetupUndoFailed'), [service, settle]),
    importFile: useCallback(async (file: LifeTemplateFile) => settle(await service.importTemplateFile(file), 'lifeTemplateFileImportFailed'), [service, settle]),
    addReadyLog: useCallback(async (areaId: number, key: string, language: string) => settle(await service.addReadyLog(areaId, key, language), 'lifeSaveFailed'), [service, settle]),
  };
}

/** The writer's areas, archived ones included, in their order; read only while `enabled`. */
export function useLifeAreas(enabled = true) {
  const service = useAuthenticatedService(createLifeService);
  return useQuery({ queryKey: LIFE_AREAS_KEY, queryFn: async () => loaded(await service.areas()), enabled });
}

/** The writer's scale presets, by name. */
export function useLifeScales() {
  const service = useAuthenticatedService(createLifeService);
  return useQuery({ queryKey: LIFE_SCALES_KEY, queryFn: async () => loaded(await service.scales()) });
}

/** One area with its sub-areas and metrics. */
export function useLifeArea(areaId: number) {
  const service = useAuthenticatedService(createLifeService);
  return useQuery({ queryKey: lifeAreaKey(areaId), queryFn: async () => loaded(await service.area(areaId)) });
}

/** Every metric and log of the writer's, read by formulas and log metrics across areas. */
export function useLifeInputs() {
  const service = useAuthenticatedService(createLifeService);
  return useQuery({ queryKey: LIFE_INPUTS_KEY, queryFn: async () => loaded(await service.inputs()) });
}

/** Every value recorded for an area's metrics (and the other areas' metrics its formulas read), by metric and period. */
export function useLifeValues(areaId: number) {
  const service = useAuthenticatedService(createLifeService);
  return useQuery({
    queryKey: lifeValuesKey(areaId),
    queryFn: async () => loaded(await service.values(areaId)),
    select: (data: LifeValueList) => new Map(data.values.map((value) => [lifeCellKey(value.metricId, value.period), value])),
  });
}

/**
 * The values of several areas (each as its page reads it), merged by metric and period, for a formula's preview to
 * read what it names in other areas; the areas not read yet add nothing.
 */
export function useLifeValuesOf(areaIds: readonly number[]): ReadonlyMap<string, LifeValue> {
  const service = useAuthenticatedService(createLifeService);
  return useQueries({
    queries: areaIds.map((areaId) => ({ queryKey: lifeValuesKey(areaId), queryFn: async () => loaded(await service.values(areaId)) })),
    combine: (results) => new Map(results.flatMap((result) => (result.data?.values ?? []).map((value) => [lifeCellKey(value.metricId, value.period), value] as const))),
  });
}

/**
 * What the writer changes in Life tracking. Each change reads the lists again (an area's metric count shows on the
 * overview, a metric's value count on its area), so every page shows what the API now holds.
 */
export function useLifeActions() {
  const service = useAuthenticatedService(createLifeService);
  const queryClient = useQueryClient();

  const run = useCallback(async <T,>(request: Promise<ServiceResult<T>>, fallback: string): LifeOutcome => {
    const result = await request;
    await queryClient.invalidateQueries({ queryKey: LIFE_QUERY_KEY });
    return result.data ? null : result.error ?? fallback;
  }, [queryClient]);

  return {
    createArea: useCallback((draft: LifeAreaDraft) => run(service.createArea(draft), 'lifeSaveFailed'), [run, service]),
    updateArea: useCallback((id: number, changes: LifeAreaChanges) => run(service.updateArea(id, changes), 'lifeSaveFailed'), [run, service]),
    reorderAreas: useCallback((ids: number[]) => run(service.reorderAreas(ids), 'lifeReorderFailed'), [run, service]),
    deleteArea: useCallback((id: number) => run(service.deleteArea(id), 'lifeDeleteFailed'), [run, service]),
    createSubArea: useCallback((areaId: number, name: string) => run(service.createSubArea(areaId, name), 'lifeSaveFailed'), [run, service]),
    updateSubArea: useCallback((id: number, name: string) => run(service.updateSubArea(id, name), 'lifeSaveFailed'), [run, service]),
    deleteSubArea: useCallback((id: number) => run(service.deleteSubArea(id), 'lifeDeleteFailed'), [run, service]),
    createMetric: useCallback((areaId: number, draft: LifeMetricDraft) => run(service.createMetric(areaId, draft), 'lifeSaveFailed'), [run, service]),
    updateMetric: useCallback((id: number, changes: LifeMetricChanges) => run(service.updateMetric(id, changes), 'lifeSaveFailed'), [run, service]),
    reorderMetrics: useCallback((areaId: number, ids: number[]) => run(service.reorderMetrics(areaId, ids), 'lifeReorderFailed'), [run, service]),
    deleteMetric: useCallback((id: number) => run(service.deleteMetric(id), 'lifeDeleteFailed'), [run, service]),
    succeedMetric: useCallback((id: number, draft: LifeMetricSuccessorDraft) => run(service.succeedMetric(id, draft), 'lifeSaveFailed'), [run, service]),
    createScale: useCallback((draft: LifeScaleDraft) => run(service.createScale(draft), 'lifeSaveFailed'), [run, service]),
    updateScale: useCallback((id: number, changes: Partial<LifeScaleDraft>) => run(service.updateScale(id, changes), 'lifeSaveFailed'), [run, service]),
    deleteScale: useCallback((id: number) => run(service.deleteScale(id), 'lifeDeleteFailed'), [run, service]),
  };
}

/** What a period's value is sent as: not applicable, a text metric's words, or a number (a choice's option key). */
function valueInput(value: LifeCellValue): LifeValueInput {
  const marker = value.marker === undefined ? {} : { marker: value.marker };
  if (value.notApplicable) return { notApplicable: true, ...marker };
  return value.text === null ? { value: value.value, ...marker } : { text: value.text, ...marker };
}

/**
 * Saves one period of a metric: a value, a text or not applicable (`value` set), or no data (`value` undefined). The
 * saved value goes straight into the area's values, so the grid does not wait for them to be read again.
 */
export function useLifeValueSave(areaId: number) {
  const service = useAuthenticatedService(createLifeService);
  const queryClient = useQueryClient();

  return useCallback(async (metric: LifeMetric, period: string, value: LifeCellValue | undefined): LifeOutcome => {
    const result = value
      ? await service.setValue(metric.id, period, valueInput(value))
      : await service.clearValue(metric.id, period);
    if (!result.data) return result.error ?? 'lifeValueSaveFailed';
    queryClient.setQueryData<LifeValueList>(lifeValuesKey(areaId), (current) => {
      const others = (current?.values ?? []).filter((item) => item.metricId !== metric.id || item.period !== period);
      return { values: value ? [...others, { metricId: metric.id, period, ...value, counted: false }] : others };
    });
    // The metric's value count changes with it
    await queryClient.invalidateQueries({ queryKey: lifeAreaKey(areaId) });
    return null;
  }, [areaId, queryClient, service]);
}

/** The most periods one request records, as the API takes them (`PUT /api/life/values`). */
export const LIFE_VALUE_BATCH_LIMIT = 200;

/** A period to record with others: its value, a text or not applicable, or null to leave it without data. */
export interface LifeValueWrite {
  readonly metricId: number;
  readonly period: string;
  readonly value: Pick<LifeCellValue, 'value' | 'text' | 'notApplicable' | 'marker'> | null;
}

/**
 * What a batch did: the periods recorded (each with what it held before, to take it back), those the API refused with
 * its code, and the translation key of why the rest could not be sent (null when every part was).
 */
export interface LifeValuesOutcome {
  readonly saved: readonly LifeValueChange[];
  readonly refused: readonly LifeValueRefusal[];
  readonly error: string | null;
}

function cellInput({ metricId, period, value }: LifeValueWrite): LifeValueCellInput {
  if (!value) return { metricId, period };
  return { metricId, period, ...valueInput(value) };
}

/**
 * Records many periods at once (a pasted block, a fill, a spreadsheet import, or taking one of them back), 200 to a
 * request, in order; a request that fails stops the rest. What was recorded goes straight into every area's values the
 * page holds, then the values and the areas (their value counts) are read again.
 */
export function useLifeValuesBatch() {
  const service = useAuthenticatedService(createLifeService);
  const queryClient = useQueryClient();

  return useCallback(async (writes: readonly LifeValueWrite[]): Promise<LifeValuesOutcome> => {
    const saved: LifeValueChange[] = [];
    const refused: LifeValueRefusal[] = [];
    let error: string | null = null;
    for (let start = 0; start < writes.length && !error; start += LIFE_VALUE_BATCH_LIMIT) {
      const result = await service.setValues(writes.slice(start, start + LIFE_VALUE_BATCH_LIMIT).map(cellInput));
      if (result.data) {
        saved.push(...result.data.saved);
        refused.push(...result.data.refused);
      } else {
        error = result.error ?? 'lifeValueSaveFailed';
      }
    }
    if (saved.length > 0) {
      const changed = new Map(saved.map((change) => [lifeCellKey(change.metricId, change.period), change]));
      queryClient.setQueriesData<LifeValueList>({ queryKey: ['life', 'values'] }, (current) => {
        if (!current) return current;
        const kept = current.values.filter((value) => !changed.has(lifeCellKey(value.metricId, value.period)));
        const held = new Set(current.values.map((value) => value.metricId));
        const added = saved.flatMap((change) => (change.after && held.has(change.metricId)
          ? [{ metricId: change.metricId, period: change.period, ...change.after, counted: false }]
          : []));
        return { values: [...kept, ...added] };
      });
      await queryClient.invalidateQueries({ queryKey: LIFE_QUERY_KEY });
    }
    return { saved, refused, error };
  }, [queryClient, service]);
}
