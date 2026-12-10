import { useMemo } from 'react';
import { useQueries } from '@tanstack/react-query';

import { useAuthenticatedService } from '../../hooks/useAuthenticatedService';
import { createLifeLogService, type LifeLogItem, type LifeMetric, type LifeWidget } from '../../services/api';
import type { TranslationFunction } from '../../types';
import { writersToday } from '../../utils/entryDate';
import type { Language } from '../../utils/translations';
import { useQuietMode } from '../QuietMode/quietMode';
import { lifeWords } from './lifeCells';
import type { LifeWidgetContext } from './lifeWidgetContext';
import { widgetAreaIds } from './lifeWidgets';
import { useLifeAreas, useLifeInputs } from './useLife';
import { useLifeAreasValues } from './useLifeAreasValues';
import { useJournalStats } from './useLifeDashboards';
import { useLifeEvents } from './useLifeEvents';
import { useLifeGoals, useLifeGoalsData } from './useLifeGoals';
import { useLifeScoreData } from './useLifeScores';
import { useLifeEraList } from '../LifeEras/useLifeEras';

/**
 * Everything a dashboard's widgets read, gathered once for the widgets shown: the values of the areas their metrics and
 * habits are in, the scores when a widget shows them, the items of the logs listed, the goals, the life events, and the
 * journal's statistics for its activity and moods. Nothing a widget does not show is read.
 */
export function useLifeWidgetContext(
  widgets: readonly LifeWidget[],
  language: Language,
  onCheck: LifeWidgetContext['onCheck'],
  t: TranslationFunction,
): LifeWidgetContext {
  const today = writersToday();
  const quiet = useQuietMode();
  const logService = useAuthenticatedService(createLifeLogService);
  const areas = useLifeAreas();
  const inputs = useLifeInputs();
  const metrics = useMemo<readonly LifeMetric[]>(() => inputs.data?.metrics ?? [], [inputs.data]);
  const kinds = new Set(widgets.map((widget) => widget.kind));
  const areaIds = useMemo(() => widgetAreaIds(widgets, metrics), [metrics, widgets]);
  const values = useLifeAreasValues(areaIds, today);
  const scores = useLifeScoreData(kinds.has('scores') || kinds.has('wheel'));
  const goals = useLifeGoals(kinds.has('goals'));
  const goalsData = useLifeGoalsData(goals.data?.goals, today, kinds.has('goals'));
  const stats = useJournalStats(kinds.has('activity') || kinds.has('moods') || kinds.has('tags'));
  const events = useLifeEvents(kinds.has('events') || kinds.has('metric'));
  const { eras } = useLifeEraList(kinds.has('metric'));
  const logIds = useMemo(() => [...new Set(widgets.flatMap((widget) => (widget.kind === 'log' && widget.logId !== null ? [widget.logId] : [])))], [widgets]);
  const itemLists = useQueries({
    queries: logIds.map((logId) => ({
      queryKey: ['life', 'logItems', logId] as const,
      queryFn: async () => {
        const result = await logService.items(logId);
        if (!result.data) throw new Error(result.error ?? 'lifeLoadFailed');
        return result.data;
      },
    })),
    combine: (results) => results.map((result) => result.data?.items),
  });
  const items = useMemo(() => new Map(logIds.flatMap((logId, index) => {
    const list = itemLists[index];
    return list ? [[logId, list as readonly LifeLogItem[]] as const] : [];
  })), [itemLists, logIds]);
  const words = useMemo(() => lifeWords(t), [t]);

  return {
    areas: areas.data?.areas ?? [],
    metrics,
    logs: inputs.data?.logs ?? [],
    values: values.values,
    valuesReady: values.ready,
    scores,
    items,
    goals: goals.data?.goals,
    goalsData,
    events: events.data?.events,
    eras,
    stats: stats.data,
    statsFailed: stats.isError,
    today,
    language,
    quiet,
    words,
    onCheck,
    t,
  };
}
