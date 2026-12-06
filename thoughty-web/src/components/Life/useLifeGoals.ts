import { useCallback, useMemo } from 'react';
import { useQueries, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuthenticatedService } from '../../hooks/useAuthenticatedService';
import {
  createLifeGoalService,
  createLifeLogService,
  createLifeService,
  type LifeGoal,
  type LifeGoalChanges,
  type LifeGoalDraft,
  type LifeLogItem,
  type LifeMetric,
  type LifeValue,
  type LifeValueList,
  type ServiceResult,
} from '../../services/api';
import { habitsOf } from './lifeHabits';
import { withCalculatedValues } from './lifeFormulaEval';
import { lifeSources } from './lifeSources';
import { lifeCellKey } from './lifeValues';
import { plannedMetrics } from './lifeWeekPlan';
import { useLifeAreas, useLifeInputs, type LifeOutcome } from './useLife';

const LIFE_GOALS_KEY = ['life', 'goals'] as const;

function loaded<T>(result: ServiceResult<T>): T {
  if (!result.data) throw new Error(result.error ?? 'lifeLoadFailed');
  return result.data;
}

/** The writer's goals, in the order they were set. */
export function useLifeGoals(enabled = true) {
  const service = useAuthenticatedService(createLifeGoalService);
  return useQuery({ queryKey: LIFE_GOALS_KEY, queryFn: async () => loaded(await service.goals()), enabled });
}

/** Sets, changes and lets goals go; each resolves to null once done, or to the translation key of why it was not. */
export function useLifeGoalActions() {
  const service = useAuthenticatedService(createLifeGoalService);
  const queryClient = useQueryClient();
  const run = useCallback(async <T,>(request: Promise<ServiceResult<T>>, fallback: string): LifeOutcome => {
    const result = await request;
    await queryClient.invalidateQueries({ queryKey: LIFE_GOALS_KEY });
    return result.data ? null : result.error ?? fallback;
  }, [queryClient]);
  return {
    create: useCallback((draft: LifeGoalDraft) => run(service.createGoal(draft), 'lifeSaveFailed'), [run, service]),
    update: useCallback((id: number, changes: LifeGoalChanges) => run(service.updateGoal(id, changes), 'lifeSaveFailed'), [run, service]),
    remove: useCallback((id: number) => run(service.deleteGoal(id), 'lifeDeleteFailed'), [run, service]),
  };
}

/** What the goals, habits and week program read across the writer's areas. */
export interface LifeGoalsData {
  readonly metrics: readonly LifeMetric[];
  /** The values of every area a goal, a habit or a planned metric is in, with its formulas worked out. */
  readonly values: ReadonlyMap<string, LifeValue>;
  /** The items of each log a goal counts, by log. */
  readonly items: ReadonlyMap<number, readonly LifeLogItem[]>;
  /** Everything needed has been read. */
  readonly ready: boolean;
  readonly failed: boolean;
}

/**
 * The metrics, values and log items the goals page (and Stats' goals beside the writing goal) needs: the values of the
 * areas holding a goal's metric, a habit or a planned metric, read as their pages read them (formulas worked out on the
 * writer's day `today`), and the items of the logs goals count.
 */
export function useLifeGoalsData(goals: readonly LifeGoal[] | undefined, today: string, enabled = true): LifeGoalsData {
  const life = useAuthenticatedService(createLifeService);
  const logService = useAuthenticatedService(createLifeLogService);
  const inputs = useLifeInputs();
  const areas = useLifeAreas();
  const metrics = useMemo(() => inputs.data?.metrics ?? [], [inputs.data]);
  const areaIds = useMemo(() => {
    const goalMetrics = new Set((goals ?? []).map((goal) => goal.metricId));
    const needed = [...metrics.filter((metric) => goalMetrics.has(metric.id)), ...habitsOf(metrics), ...plannedMetrics(metrics)];
    return [...new Set(needed.map((metric) => metric.areaId))].sort((left, right) => left - right);
  }, [goals, metrics]);
  const logIds = useMemo(() => [...new Set((goals ?? []).flatMap((goal) => (goal.logId === null ? [] : [goal.logId])))], [goals]);
  const valueLists = useQueries({
    queries: areaIds.map((areaId) => ({
      queryKey: ['life', 'values', areaId] as const,
      queryFn: async () => loaded(await life.values(areaId)),
      enabled,
    })),
    combine: (results) => ({ lists: results.map((result) => result.data as LifeValueList | undefined), failed: results.some((result) => result.isError) }),
  });
  const itemLists = useQueries({
    queries: logIds.map((logId) => ({
      queryKey: ['life', 'logItems', logId] as const,
      queryFn: async () => loaded(await logService.items(logId)),
      enabled,
    })),
    combine: (results) => ({ lists: results.map((result) => result.data?.items), failed: results.some((result) => result.isError) }),
  });

  const values = useMemo(() => {
    const merged = new Map<string, LifeValue>();
    areaIds.forEach((areaId, index) => {
      const list = valueLists.lists[index];
      const area = areas.data?.areas.find((each) => each.id === areaId);
      if (!list || !area) return;
      const own = new Map(list.values.map((value) => [lifeCellKey(value.metricId, value.period), value] as const));
      const sources = lifeSources(areaId, metrics.filter((metric) => metric.areaId === areaId), inputs.data, areas.data?.areas);
      for (const [key, value] of withCalculatedValues(area, sources.metrics, own, today, sources.areas)) merged.set(key, value);
    });
    return merged;
  }, [areaIds, areas.data, inputs.data, metrics, today, valueLists.lists]);
  const items = useMemo(() => new Map(logIds.flatMap((logId, index) => {
    const list = itemLists.lists[index];
    return list ? [[logId, list] as const] : [];
  })), [itemLists.lists, logIds]);

  return {
    metrics,
    values,
    items,
    ready: inputs.isSuccess && areas.isSuccess && valueLists.lists.every(Boolean) && itemLists.lists.every(Boolean),
    failed: inputs.isError || areas.isError || valueLists.failed || itemLists.failed,
  };
}

/**
 * Checks a habit off for a period (yes), or takes the check back (no data), and puts the change straight into its area's
 * values so the streak follows at once; the area is read again for its value counts.
 */
export function useHabitCheck() {
  const service = useAuthenticatedService(createLifeService);
  const queryClient = useQueryClient();
  return useCallback(async (metric: Pick<LifeMetric, 'id' | 'areaId'>, period: string, done: boolean): LifeOutcome => {
    const result = done ? await service.setValue(metric.id, period, { value: 1 }) : await service.clearValue(metric.id, period);
    if (!result.data) return result.error ?? 'lifeValueSaveFailed';
    queryClient.setQueryData<LifeValueList>(['life', 'values', metric.areaId], (current) => {
      if (!current) return current;
      const others = current.values.filter((value) => value.metricId !== metric.id || value.period !== period);
      return { values: done ? [...others, { metricId: metric.id, period, value: 1, text: null, notApplicable: false, counted: false }] : others };
    });
    await queryClient.invalidateQueries({ queryKey: ['life', 'area', metric.areaId] });
    return null;
  }, [queryClient, service]);
}
