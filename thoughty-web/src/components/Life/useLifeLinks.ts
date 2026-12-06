import { useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuthenticatedService } from '../../hooks/useAuthenticatedService';
import {
  createDiariesService,
  createEntriesService,
  createLifeLinkService,
  createLifeService,
  type LifeAreaChanges,
  type LifeCheckIn,
  type LifeCheckInReminderChanges,
  type LifeMetric,
  type ServiceResult,
} from '../../services/api';
import { writersToday } from '../../utils/entryDate';
import type { LifeCellValue } from './lifeValues';
import { LIFE_QUERY_KEY, type LifeOutcome } from './useLife';

const ENTRY_LINKS_KEY = ['life', 'entry-links'] as const;
const REMINDER_KEY = ['life', 'check-in-reminder'] as const;
const checkInKey = (today: string) => ['life', 'check-in', today] as const;
/** The journal's own key for the writer's diaries, so both read one list. */
const DIARIES_KEY = ['app', 'diaries'] as const;

function loaded<T>(result: ServiceResult<T>): T {
  if (!result.data) throw new Error(result.error ?? 'lifeLoadFailed');
  return result.data;
}

/** The writer's own diaries, which an area can show the entries of. */
export function useLifeDiaries() {
  const service = useAuthenticatedService(createDiariesService);
  return useQuery({ queryKey: DIARIES_KEY, queryFn: () => service.fetchDiaries() });
}

/** Every note on a value (an entry linked to a period of a metric), the latest period first. */
export function useLifeEntryLinks(enabled = true) {
  const service = useAuthenticatedService(createLifeLinkService);
  return useQuery({ queryKey: ENTRY_LINKS_KEY, queryFn: async () => loaded(await service.entryLinks()).links, enabled });
}

/** The latest entries of an area's diary and tags, `limit` of them. */
export function useLifeAreaEntries(areaId: number, limit: number, enabled: boolean) {
  const service = useAuthenticatedService(createLifeLinkService);
  return useQuery({
    queryKey: ['life', 'area-entries', areaId, limit],
    queryFn: async () => loaded(await service.areaEntries(areaId, limit)),
    enabled,
    placeholderData: (previous) => previous,
  });
}

/** What the check-in fills on the writer's day. */
export function useLifeCheckIn(today: string) {
  const service = useAuthenticatedService(createLifeLinkService);
  return useQuery({ queryKey: checkInKey(today), queryFn: async () => loaded(await service.checkIn(today)) });
}

/**
 * Notes on values: writing one saves a private entry for the writer's day (in the area's diary when it has one, else the
 * default diary, as quick capture does) and links it to the period; a link can be taken away, keeping the entry. Each
 * reads Life tracking again, so every list shows the note.
 */
export function useLifeNoteActions() {
  const entries = useAuthenticatedService(createEntriesService);
  const links = useAuthenticatedService(createLifeLinkService);
  const queryClient = useQueryClient();
  const settle = useCallback(() => queryClient.invalidateQueries({ queryKey: LIFE_QUERY_KEY }), [queryClient]);

  const write = useCallback(async (metric: LifeMetric, period: string, text: string, diaryId: number | null): LifeOutcome => {
    const created = await entries.createEntry({ text, tags: [], date: writersToday(), visibility: 'private', format: 'plain', diaryId });
    if (!created.success || !created.entryId) return created.error || 'lifeNoteSaveFailed';
    const linked = await links.linkEntry(metric.id, period, created.entryId);
    await settle();
    return linked.data ? null : linked.error ?? 'lifeNoteSaveFailed';
  }, [entries, links, settle]);

  const unlink = useCallback(async (id: number): LifeOutcome => {
    const result = await links.unlinkEntry(id);
    await settle();
    return result.data ? null : result.error ?? 'lifeNoteUnlinkFailed';
  }, [links, settle]);

  return { write, unlink };
}

/** Links an area to a diary and tags. */
export function useLifeAreaLinkSave() {
  const service = useAuthenticatedService(createLifeService);
  const queryClient = useQueryClient();
  return useCallback(async (areaId: number, changes: Pick<LifeAreaChanges, 'diaryId' | 'tags'>): LifeOutcome => {
    const result = await service.updateArea(areaId, changes);
    await queryClient.invalidateQueries({ queryKey: LIFE_QUERY_KEY });
    return result.data ? null : result.error ?? 'lifeSaveFailed';
  }, [queryClient, service]);
}

/** What a period's value is sent as: not applicable, a text metric's words, or a number (a choice's option key). */
const valueInput = (value: LifeCellValue) => {
  if (value.notApplicable) return { notApplicable: true };
  return value.text === null ? { value: value.value } : { text: value.text };
};

/**
 * Saves one period of a metric from the check-in: a value, or no data (`value` undefined). The check-in's values change
 * at once; the area's grids and counts are read again.
 */
export function useLifeCheckInSave(today: string) {
  const service = useAuthenticatedService(createLifeService);
  const queryClient = useQueryClient();
  return useCallback(async (metric: LifeMetric, period: string, value: LifeCellValue | undefined): LifeOutcome => {
    const result = value ? await service.setValue(metric.id, period, valueInput(value)) : await service.clearValue(metric.id, period);
    if (!result.data) return result.error ?? 'lifeValueSaveFailed';
    queryClient.setQueryData<LifeCheckIn>(checkInKey(today), (current) => {
      if (!current) return current;
      const others = current.values.filter((item) => item.metricId !== metric.id || item.period !== period);
      return { ...current, values: value ? [...others, { metricId: metric.id, period, ...value }] : others };
    });
    await queryClient.invalidateQueries({ queryKey: ['life', 'values', metric.areaId] });
    await queryClient.invalidateQueries({ queryKey: ['life', 'area', metric.areaId] });
    return null;
  }, [queryClient, service, today]);
}

/** The check-in reminder's setting, and saving it. */
export function useLifeCheckInReminder() {
  const service = useAuthenticatedService(createLifeLinkService);
  const queryClient = useQueryClient();
  const setting = useQuery({ queryKey: REMINDER_KEY, queryFn: async () => loaded(await service.reminder()) });
  const save = useCallback(async (changes: LifeCheckInReminderChanges) => {
    const result = await service.saveReminder(changes);
    if (result.data) queryClient.setQueryData(REMINDER_KEY, result.data);
    return result;
  }, [queryClient, service]);
  return { setting, save };
}
