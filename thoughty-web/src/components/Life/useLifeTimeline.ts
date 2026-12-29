import { useMemo } from 'react';
import { useQueries } from '@tanstack/react-query';

import { useAuthenticatedService } from '../../hooks/useAuthenticatedService';
import { createLifeLogService, type LifeArea, type LifeEvent, type LifeLog, type LifeLogItem } from '../../services/api';
import { useLifeEraList } from '../LifeEras/useLifeEras';
import { lifeLoaded } from './lifeQueryUtils';
import { stateSpansOf, type LifeStateSpan } from './lifeStateSpans';
import { useLifeAreas, useLifeInputs } from './useLife';
import { useLifeEvents } from './useLifeEvents';

/** A log item placed on the timeline: one done or under way, with a day, and the log and area it is in. */
export interface TimelineItem {
  readonly item: LifeLogItem;
  readonly log: LifeLog;
}

/** What the life timeline shows, read as the other pages read it. */
export interface LifeTimelineData {
  readonly areas: readonly LifeArea[];
  readonly eras: ReturnType<typeof useLifeEraList>['eras'];
  readonly spans: readonly LifeStateSpan[];
  readonly events: readonly LifeEvent[];
  readonly items: readonly TimelineItem[];
  /** The earliest day of anything dated, for the whole life's window. */
  readonly first: string | null;
  readonly ready: boolean;
  readonly failed: boolean;
}

const PLACED_STATUSES = new Set(['done', 'in_progress']);

/**
 * The life timeline's data (ADR 0029 › Life timeline, events and state spans): the writer's eras (state spans among
 * them), life events and the items of every log done or under way with a day, a request per log as the logs' pages
 * read them (the same keys, so an item saved there shows here). The scores come from `useLifeScoreData`.
 */
export function useLifeTimeline(options?: { readonly excludeSensitive?: boolean }): LifeTimelineData {
  const excludeSensitive = options?.excludeSensitive ?? false;
  const service = useAuthenticatedService(createLifeLogService);
  const areas = useLifeAreas();
  const inputs = useLifeInputs();
  const { list: eraList, eras } = useLifeEraList();
  const events = useLifeEvents();
  const allAreas = useMemo(() => areas.data?.areas ?? [], [areas.data]);
  const sensitiveIds = useMemo(
    () => new Set(excludeSensitive ? allAreas.filter((area) => area.sensitive).map((area) => area.id) : []),
    [allAreas, excludeSensitive],
  );
  const visibleAreas = useMemo(() => allAreas.filter((area) => !sensitiveIds.has(area.id)), [allAreas, sensitiveIds]);
  const logs = useMemo(
    () => (excludeSensitive && !areas.isSuccess ? [] : (inputs.data?.logs ?? []).filter((log) => !sensitiveIds.has(log.areaId))),
    [areas.isSuccess, excludeSensitive, inputs.data, sensitiveIds],
  );
  const itemLists = useQueries({
    queries: logs.map((log) => ({
      queryKey: ['life', 'logItems', log.id] as const,
      queryFn: async () => lifeLoaded(await service.items(log.id)),
    })),
    combine: (results) => ({ lists: results.map((result) => result.data?.items), failed: results.some((result) => result.isError) }),
  });
  const items = useMemo(() => logs.flatMap((log, index) => (itemLists.lists[index] ?? [])
    .filter((item) => item.occurredOn !== null && PLACED_STATUSES.has(item.status))
    .map((item) => ({ item, log }))), [itemLists.lists, logs]);
  const spans = useMemo(() => stateSpansOf(eras), [eras]);
  const eventList = useMemo(
    () => (events.data?.events ?? []).filter((event) => event.areaId === null || !sensitiveIds.has(event.areaId)),
    [events.data, sensitiveIds],
  );
  const first = useMemo(() => {
    const days = [...eras.map((era) => era.startDate), ...eventList.map((event) => event.date), ...items.map(({ item }) => item.occurredOn!)];
    return days.length > 0 ? days.reduce((earliest, day) => (day < earliest ? day : earliest)) : null;
  }, [eras, eventList, items]);
  return {
    areas: visibleAreas,
    eras,
    spans,
    events: eventList,
    items,
    first,
    ready: areas.isSuccess && inputs.isSuccess && eraList.isSuccess && events.isSuccess && itemLists.lists.every(Boolean),
    failed: areas.isError || inputs.isError || eraList.isError || events.isError || itemLists.failed,
  };
}
