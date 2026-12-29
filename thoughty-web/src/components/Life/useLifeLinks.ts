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
  type LifeLogItem,
  type LifeMetric,
} from '../../services/api';
import { writersToday } from '../../utils/entryDate';
import type { LifeCellValue } from './lifeValues';
import { lifeLoaded, type LifeOutcome } from './lifeQueryUtils';
import { LIFE_QUERY_KEY } from './useLife';

const ENTRY_LINKS_KEY = ['life', 'entry-links'] as const;
const REMINDER_KEY = ['life', 'check-in-reminder'] as const;
const checkInKey = (today: string) => ['life', 'check-in', today] as const;
/** The journal's own key for the writer's diaries, so both read one list. */
const DIARIES_KEY = ['app', 'diaries'] as const;

/** The writer's own diaries, which an area can show the entries of. */
export function useLifeDiaries() {
  const service = useAuthenticatedService(createDiariesService);
  return useQuery({ queryKey: DIARIES_KEY, queryFn: () => service.fetchDiaries() });
}

/** Every note on a value (an entry linked to a period of a metric), the latest period first. */
export function useLifeEntryLinks(enabled = true) {
  const service = useAuthenticatedService(createLifeLinkService);
  return useQuery({ queryKey: ENTRY_LINKS_KEY, queryFn: async () => lifeLoaded(await service.entryLinks()).links, enabled });
}

/** The latest entries of an area's diary and tags, `limit` of them. */
export function useLifeAreaEntries(areaId: number, limit: number, enabled: boolean) {
  const service = useAuthenticatedService(createLifeLinkService);
  return useQuery({
    queryKey: ['life', 'area-entries', areaId, limit],
    queryFn: async () => lifeLoaded(await service.areaEntries(areaId, limit)),
    enabled,
    placeholderData: (previous) => previous,
  });
}

/** The writer's entries dated during a log item's days, `limit` of them. */
export function useLifeItemEntries(itemId: number, limit: number, enabled: boolean) {
  const service = useAuthenticatedService(createLifeLinkService);
  return useQuery({
    queryKey: ['life', 'item-entries', itemId, limit],
    queryFn: async () => lifeLoaded(await service.itemEntries(itemId, limit)),
    enabled,
    placeholderData: (previous) => previous,
  });
}

/** What the check-in fills on the writer's day. */
export function useLifeCheckIn(today: string) {
  const service = useAuthenticatedService(createLifeLinkService);
  return useQuery({ queryKey: checkInKey(today), queryFn: async () => lifeLoaded(await service.checkIn(today)) });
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

  /** Writes a note on a period of an area as a whole (not tied to one metric). */
  const writeForArea = useCallback(async (areaId: number, frequency: LifeMetric['frequency'], period: string, text: string, diaryId: number | null): LifeOutcome => {
    const created = await entries.createEntry({ text, tags: [], date: writersToday(), visibility: 'private', format: 'plain', diaryId });
    if (!created.success || !created.entryId) return created.error || 'lifeNoteSaveFailed';
    const linked = await links.linkAreaEntry(areaId, frequency, period, created.entryId);
    await settle();
    return linked.data ? null : linked.error ?? 'lifeNoteSaveFailed';
  }, [entries, links, settle]);

  const unlink = useCallback(async (id: number): LifeOutcome => {
    const result = await links.unlinkEntry(id);
    await settle();
    return result.data ? null : result.error ?? 'lifeNoteUnlinkFailed';
  }, [links, settle]);

  /** Writes an entry about a log item (a trip, a book): a private entry for the writer's day, linked to the item. */
  const writeAboutItem = useCallback(async (item: Pick<LifeLogItem, 'id'>, text: string, diaryId: number | null): LifeOutcome => {
    const created = await entries.createEntry({ text, tags: [], date: writersToday(), visibility: 'private', format: 'plain', diaryId });
    if (!created.success || !created.entryId) return created.error || 'lifeNoteSaveFailed';
    const linked = await links.linkItemEntry(item.id, created.entryId);
    await settle();
    return linked.data ? null : linked.error ?? 'lifeNoteSaveFailed';
  }, [entries, links, settle]);

  return { write, writeForArea, unlink, writeAboutItem };
}

/**
 * The check-in's reflection (ADR 0029 › Counters, item links and reflections): writing one saves a private entry for the
 * writer's day `today` from the **Life check-in** template (its text as edited, its tags and format), in the default
 * diary, and keeps it with that day's check-in; letting it go keeps the entry.
 */
export function useLifeReflectionActions(today: string) {
  const entries = useAuthenticatedService(createEntriesService);
  const links = useAuthenticatedService(createLifeLinkService);
  const queryClient = useQueryClient();
  const settle = useCallback(() => queryClient.invalidateQueries({ queryKey: checkInKey(today) }), [queryClient, today]);

  const write = useCallback(async (text: string, template: { tags: string[]; format: 'plain' | 'markdown' }): LifeOutcome => {
    const created = await entries.createEntry({ text, tags: template.tags, date: today, visibility: 'private', format: template.format, diaryId: null });
    if (!created.success || !created.entryId) return created.error || 'lifeReflectionSaveFailed';
    const kept = await links.keepReflection(today, created.entryId);
    await settle();
    return kept.data ? null : kept.error ?? 'lifeReflectionSaveFailed';
  }, [entries, links, settle, today]);

  const drop = useCallback(async (id: number): LifeOutcome => {
    const result = await links.dropReflection(id);
    await settle();
    return result.data ? null : result.error ?? 'lifeReflectionRemoveFailed';
  }, [links, settle]);

  return { write, drop };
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

/** What a period's value is sent as: not applicable, a text metric's words, or a number (a choice's option key), with its marker and partial coverage. */
const valueInput = (value: LifeCellValue) => {
  const marker = value.marker === undefined ? {} : { marker: value.marker };
  const coverage = value.coverage === undefined ? {} : { coverage: value.coverage };
  if (value.notApplicable) return { notApplicable: true, ...marker };
  return value.text === null ? { value: value.value, ...marker, ...coverage } : { text: value.text, ...marker, ...coverage };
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
      return { ...current, values: value ? [...others, { metricId: metric.id, period, ...value, counted: false }] : others };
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
  const setting = useQuery({ queryKey: REMINDER_KEY, queryFn: async () => lifeLoaded(await service.reminder()) });
  const save = useCallback(async (changes: LifeCheckInReminderChanges) => {
    const result = await service.saveReminder(changes);
    if (result.data) queryClient.setQueryData(REMINDER_KEY, result.data);
    return result;
  }, [queryClient, service]);
  return { setting, save };
}
