import { useMemo } from 'react';
import { useQueries } from '@tanstack/react-query';

import { useAuthenticatedService } from '../../hooks/useAuthenticatedService';
import { createLifeLogService, type LifeLogItem, type LifeMetric, type LifeWidget } from '../../services/api';
import type { TranslationFunction } from '../../types';
import { writersToday } from '../../utils/entryDate';
import type { Language } from '../../utils/translations';
import { useQuietMode } from '../QuietMode/quietMode';
import { lifeWords } from './lifeCells';
import { lifeLoaded } from './lifeQueryUtils';
import type { LifeWidgetContext } from './lifeWidgetContext';
import { widgetAreaIds, showsMetric } from './lifeWidgets';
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
  const areasReady = areas.isSuccess;
  const allAreas = useMemo(() => areas.data?.areas ?? [], [areas.data]);
  const sensitiveAreaIds = useMemo(() => new Set(allAreas.filter((area) => area.sensitive).map((area) => area.id)), [allAreas]);
  const visibleAreas = useMemo(() => allAreas.filter((area) => !area.sensitive), [allAreas]);
  const allMetrics = useMemo<readonly LifeMetric[]>(() => inputs.data?.metrics ?? [], [inputs.data]);
  const metrics = useMemo<readonly LifeMetric[]>(() => allMetrics.filter((metric) => !sensitiveAreaIds.has(metric.areaId)), [allMetrics, sensitiveAreaIds]);
  const allLogs = useMemo(() => inputs.data?.logs ?? [], [inputs.data]);
  const logs = useMemo(() => allLogs.filter((log) => !sensitiveAreaIds.has(log.areaId)), [allLogs, sensitiveAreaIds]);
  const hiddenWidgetIds = useMemo(() => {
    const hidden = new Set<number>();
    for (const widget of widgets) {
      if (showsMetric(widget.kind) && widget.metricId !== null) {
        const metric = allMetrics.find((each) => each.id === widget.metricId);
        if (metric && sensitiveAreaIds.has(metric.areaId)) hidden.add(widget.id);
      } else if (widget.kind === 'log' && widget.logId !== null) {
        const log = allLogs.find((each) => each.id === widget.logId);
        if (log && sensitiveAreaIds.has(log.areaId)) hidden.add(widget.id);
      }
    }
    return hidden;
  }, [allLogs, allMetrics, sensitiveAreaIds, widgets]);
  const visibleWidgets = useMemo(() => widgets.filter((widget) => !hiddenWidgetIds.has(widget.id)), [hiddenWidgetIds, widgets]);
  const kinds = new Set(visibleWidgets.map((widget) => widget.kind));
  const areaIds = useMemo(() => widgetAreaIds(visibleWidgets, metrics), [metrics, visibleWidgets]);
  const values = useLifeAreasValues(areaIds, today, areasReady);
  const scores = useLifeScoreData(areasReady && (kinds.has('scores') || kinds.has('wheel')), { excludeSensitive: true });
  const goals = useLifeGoals(kinds.has('goals'));
  const visibleGoals = useMemo(() => goals.data?.goals.filter((goal) => {
    if (goal.metricId !== null) {
      const metric = allMetrics.find((each) => each.id === goal.metricId);
      if (metric && sensitiveAreaIds.has(metric.areaId)) return false;
    }
    if (goal.logId !== null) {
      const log = allLogs.find((each) => each.id === goal.logId);
      if (log && sensitiveAreaIds.has(log.areaId)) return false;
    }
    return true;
  }), [allLogs, allMetrics, goals.data, sensitiveAreaIds]);
  const goalsData = useLifeGoalsData(visibleGoals, today, areasReady && kinds.has('goals'), sensitiveAreaIds);
  const stats = useJournalStats(kinds.has('activity') || kinds.has('moods') || kinds.has('tags'));
  const events = useLifeEvents(kinds.has('events') || kinds.has('metric'));
  const visibleEvents = useMemo(
    () => events.data?.events.filter((event) => event.areaId === null || !sensitiveAreaIds.has(event.areaId)),
    [events.data, sensitiveAreaIds],
  );
  const { eras } = useLifeEraList(kinds.has('metric'));
  const logIds = useMemo(
    () => (areasReady ? [...new Set(visibleWidgets.flatMap((widget) => (widget.kind === 'log' && widget.logId !== null ? [widget.logId] : [])))] : []),
    [areasReady, visibleWidgets],
  );
  const itemLists = useQueries({
    queries: logIds.map((logId) => ({
      queryKey: ['life', 'logItems', logId] as const,
      queryFn: async () => lifeLoaded(await logService.items(logId)),
    })),
    combine: (results) => results.map((result) => result.data?.items),
  });
  const items = useMemo(() => new Map(logIds.flatMap((logId, index) => {
    const list = itemLists[index];
    return list ? [[logId, list as readonly LifeLogItem[]] as const] : [];
  })), [itemLists, logIds]);
  const words = useMemo(() => lifeWords(t), [t]);

  return {
    areas: visibleAreas,
    metrics,
    logs,
    hiddenWidgetIds,
    values: values.values,
    valuesReady: values.ready,
    scores,
    items,
    goals: visibleGoals,
    goalsData,
    events: visibleEvents,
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
