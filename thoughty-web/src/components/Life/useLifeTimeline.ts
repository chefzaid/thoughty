import { useMemo } from 'react';
import { useQueries } from '@tanstack/react-query';

import { useAuthenticatedService } from '../../hooks/useAuthenticatedService';
import { createLifeLogService, type LifeArea, type LifeEvent, type LifeLog, type LifeLogItem, type ServiceResult } from '../../services/api';
import { useLifeEraList } from '../LifeEras/useLifeEras';
import { stateSpansOf, type LifeStateSpan } from './lifeStateSpans';
import { useLifeAreas, useLifeInputs } from './useLife';
import { useLifeEvents } from './useLifeEvents';

function loaded<T>(result: ServiceResult<T>): T {
  if (!result.data) throw new Error(result.error ?? 'lifeLoadFailed');
  return result.data;
}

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
export function useLifeTimeline(): LifeTimelineData {
  const service = useAuthenticatedService(createLifeLogService);
  const areas = useLifeAreas();
  const inputs = useLifeInputs();
  const { list: eraList, eras } = useLifeEraList();
  const events = useLifeEvents();
  const logs = useMemo(() => inputs.data?.logs ?? [], [inputs.data]);
  const itemLists = useQueries({
    queries: logs.map((log) => ({
      queryKey: ['life', 'logItems', log.id] as const,
      queryFn: async () => loaded(await service.items(log.id)),
    })),
    combine: (results) => ({ lists: results.map((result) => result.data?.items), failed: results.some((result) => result.isError) }),
  });
  const items = useMemo(() => logs.flatMap((log, index) => (itemLists.lists[index] ?? [])
    .filter((item) => item.occurredOn !== null && PLACED_STATUSES.has(item.status))
    .map((item) => ({ item, log }))), [itemLists.lists, logs]);
  const spans = useMemo(() => stateSpansOf(eras), [eras]);
  const eventList = useMemo(() => events.data?.events ?? [], [events.data]);
  const first = useMemo(() => {
    const days = [...eras.map((era) => era.startDate), ...eventList.map((event) => event.date), ...items.map(({ item }) => item.occurredOn!)];
    return days.length > 0 ? days.reduce((earliest, day) => (day < earliest ? day : earliest)) : null;
  }, [eras, eventList, items]);
  return {
    areas: areas.data?.areas ?? [],
    eras,
    spans,
    events: eventList,
    items,
    first,
    ready: areas.isSuccess && inputs.isSuccess && eraList.isSuccess && events.isSuccess && itemLists.lists.every(Boolean),
    failed: areas.isError || inputs.isError || eraList.isError || events.isError || itemLists.failed,
  };
}
