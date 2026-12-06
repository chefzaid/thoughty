import { useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '../../contexts/AuthContext';
import { useAuthenticatedService } from '../../hooks/useAuthenticatedService';
import {
  createLifeDashboardService,
  type LifeDashboardList,
  type LifeWidgetChanges,
  type LifeWidgetDraft,
  type ServiceResult,
} from '../../services/api';
import { writersToday } from '../../utils/entryDate';
import { writersTimeZone } from '../../utils/timeZone';
import type { StatsData } from '../Stats/emptyStats';
import type { LifeOutcome } from './useLife';

const LIFE_DASHBOARDS_KEY = ['life', 'dashboards'] as const;

function loaded<T>(result: ServiceResult<T>): T {
  if (!result.data) throw new Error(result.error ?? 'lifeLoadFailed');
  return result.data;
}

/** The writer's dashboards in their order, each with its widgets in theirs. */
export function useLifeDashboards() {
  const service = useAuthenticatedService(createLifeDashboardService);
  return useQuery({ queryKey: LIFE_DASHBOARDS_KEY, queryFn: async () => loaded(await service.dashboards()) });
}

/**
 * Adds, renames, orders and deletes dashboards and their widgets; each resolves to null once done, or to the translation
 * key of why it was not, and the dashboards are read again. A new order shows at once, before the API answers, so a
 * widget moved from the keyboard keeps its place and its focus.
 */
export function useLifeDashboardActions() {
  const service = useAuthenticatedService(createLifeDashboardService);
  const queryClient = useQueryClient();
  const run = useCallback(async <T,>(request: Promise<ServiceResult<T>>, fallback: string): LifeOutcome => {
    const result = await request;
    await queryClient.invalidateQueries({ queryKey: LIFE_DASHBOARDS_KEY });
    return result.data ? null : result.error ?? fallback;
  }, [queryClient]);
  const reordered = useCallback((change: (list: LifeDashboardList) => LifeDashboardList) => {
    queryClient.setQueryData<LifeDashboardList>(LIFE_DASHBOARDS_KEY, (current) => (current ? change(current) : current));
  }, [queryClient]);
  return {
    create: useCallback(async (name: string, widgets: LifeWidgetDraft[] = []): Promise<{ id: number } | { error: string }> => {
      const result = await service.createDashboard(name, widgets);
      await queryClient.invalidateQueries({ queryKey: LIFE_DASHBOARDS_KEY });
      return result.data ? { id: result.data.id } : { error: result.error ?? 'lifeSaveFailed' };
    }, [queryClient, service]),
    rename: useCallback((id: number, name: string) => run(service.renameDashboard(id, name), 'lifeSaveFailed'), [run, service]),
    remove: useCallback((id: number) => run(service.deleteDashboard(id), 'lifeDeleteFailed'), [run, service]),
    reorder: useCallback((ids: number[]) => {
      reordered((list) => ({ ...list, dashboards: ids.flatMap((id) => list.dashboards.filter((dashboard) => dashboard.id === id)) }));
      return run(service.reorderDashboards(ids), 'lifeReorderFailed');
    }, [reordered, run, service]),
    addWidget: useCallback((dashboardId: number, draft: LifeWidgetDraft) => run(service.addWidget(dashboardId, draft), 'lifeSaveFailed'), [run, service]),
    updateWidget: useCallback((id: number, changes: LifeWidgetChanges) => run(service.updateWidget(id, changes), 'lifeSaveFailed'), [run, service]),
    removeWidget: useCallback((id: number) => run(service.deleteWidget(id), 'lifeDeleteFailed'), [run, service]),
    reorderWidgets: useCallback((dashboardId: number, ids: number[]) => {
      reordered((list) => ({
        ...list,
        dashboards: list.dashboards.map((dashboard) => (dashboard.id === dashboardId
          ? { ...dashboard, widgets: ids.flatMap((id) => dashboard.widgets.filter((widget) => widget.id === id)) }
          : dashboard)),
      }));
      return run(service.reorderWidgets(dashboardId, ids), 'lifeReorderFailed');
    }, [reordered, run, service]),
  };
}

/**
 * The journal's statistics across every diary, for the dashboards' writing activity and moods: read as Stats reads them,
 * up to the writer's day and in their time zone, once while a widget needs them.
 */
export function useJournalStats(enabled: boolean) {
  const { authFetch } = useAuth();
  return useQuery({
    queryKey: ['stats', 'lifeDashboard'],
    enabled,
    queryFn: async (): Promise<StatsData> => {
      const params = new URLSearchParams({ today: writersToday(), timeZone: writersTimeZone() });
      const response = await authFetch(`/api/stats?${params}`);
      if (!response.ok) throw new Error('statsLoadError');
      return (await response.json()) as StatsData;
    },
  });
}
