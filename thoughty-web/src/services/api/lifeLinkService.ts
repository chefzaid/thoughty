import { jsonBody as json, requestJson, type AuthFetchFunction, type ServiceResult } from './base';
import type { components } from '../../generated/openapi';

type Schemas = components['schemas'];
export type LifeEntryLink = Schemas['LifeEntryLinkResponseDto'];
export type LifeEntryLinkList = Schemas['LifeEntryLinkListResponseDto'];
export type LifeAreaEntry = Schemas['LifeAreaEntryDto'];
export type LifeAreaEntries = Schemas['LifeAreaEntriesResponseDto'];
export type LifeCheckIn = Schemas['LifeCheckInResponseDto'];
export type LifeCheckInReminder = Schemas['LifeCheckInReminderDto'];
export type LifeCheckInReminderChanges = Schemas['UpdateLifeCheckInReminderDto'];
export type LifeCheckInReflection = Schemas['LifeCheckInReflectionResponseDto'];
type Success = Schemas['SuccessResponseDto'];

/**
 * Life tracking's links to the journal and its check-in (ADR 0029 › Links and check-ins): entries written about a value
 * or a log item (notes), the entries of an area's diary and tags, what the check-in asks for, its reflections and its
 * reminder. Errors are translation keys, or the API's coded reason.
 */
export const createLifeLinkService = (authFetch: AuthFetchFunction) => ({
  /** Every note on a value, the latest period first. */
  entryLinks(): Promise<ServiceResult<LifeEntryLinkList>> {
    return requestJson(authFetch('/api/life/entry-links'), 'lifeLoadFailed');
  },
  /** Links one of the writer's entries to a period of a metric, as a note on its value. */
  linkEntry(metricId: number, period: string, entryId: number): Promise<ServiceResult<LifeEntryLink>> {
    return requestJson(authFetch(`/api/life/metrics/${metricId}/entry-links`, { method: 'POST', ...json({ period, entryId }) }), 'lifeNoteSaveFailed');
  },
  /** Links one of the writer's entries to a period of an area as a whole (not tied to one metric). */
  linkAreaEntry(areaId: number, frequency: Schemas['CreateLifeAreaEntryLinkDto']['frequency'], period: string, entryId: number): Promise<ServiceResult<LifeEntryLink>> {
    return requestJson(authFetch(`/api/life/areas/${areaId}/entry-links`, { method: 'POST', ...json({ frequency, period, entryId }) }), 'lifeNoteSaveFailed');
  },
  /** Links one of the writer's entries to a log item, as an entry about it. */
  linkItemEntry(itemId: number, entryId: number): Promise<ServiceResult<LifeEntryLink>> {
    return requestJson(authFetch(`/api/life/log-items/${itemId}/entry-links`, { method: 'POST', ...json({ entryId }) }), 'lifeNoteSaveFailed');
  },
  unlinkEntry(id: number): Promise<ServiceResult<Success>> {
    return requestJson(authFetch(`/api/life/entry-links/${id}`, { method: 'DELETE' }), 'lifeNoteUnlinkFailed');
  },
  /** The latest entries in the area's diary or carrying one of its tags. */
  areaEntries(areaId: number, limit: number): Promise<ServiceResult<LifeAreaEntries>> {
    return requestJson(authFetch(`/api/life/areas/${areaId}/entries?${new URLSearchParams({ limit: String(limit) })}`), 'lifeAreaEntriesFailed');
  },
  /** Entries written during a log item's days (such as a trip). */
  itemEntries(itemId: number, limit: number): Promise<ServiceResult<LifeAreaEntries>> {
    return requestJson(authFetch(`/api/life/log-items/${itemId}/entries?${new URLSearchParams({ limit: String(limit) })}`), 'lifeAreaEntriesFailed');
  },
  /** What the check-in fills on the writer's day `today`. */
  checkIn(today: string): Promise<ServiceResult<LifeCheckIn>> {
    return requestJson(authFetch(`/api/life/check-in?${new URLSearchParams({ today })}`), 'lifeLoadFailed');
  },
  /** Keeps one of the writer's entries as the reflection of the check-in of `day`. */
  keepReflection(day: string, entryId: number): Promise<ServiceResult<LifeCheckInReflection>> {
    return requestJson(authFetch('/api/life/check-in/reflections', { method: 'POST', ...json({ day, entryId }) }), 'lifeReflectionSaveFailed');
  },
  /** Lets a reflection go; the entry stays. */
  dropReflection(id: number): Promise<ServiceResult<Success>> {
    return requestJson(authFetch(`/api/life/check-in/reflections/${id}`, { method: 'DELETE' }), 'lifeReflectionRemoveFailed');
  },
  reminder(): Promise<ServiceResult<LifeCheckInReminder>> {
    return requestJson(authFetch('/api/life/check-in/reminder'), 'lifeCheckInReminderLoadFailed');
  },
  saveReminder(changes: LifeCheckInReminderChanges): Promise<ServiceResult<LifeCheckInReminder>> {
    return requestJson(authFetch('/api/life/check-in/reminder', { method: 'PUT', ...json(changes) }), 'lifeCheckInReminderSaveFailed');
  },
});

export type LifeLinkService = ReturnType<typeof createLifeLinkService>;
