import {
  readApiErrorMessage,
  requestAction,
  requestOk,
  requestOptionalJson,
  safeJsonParse,
  type AuthFetchFunction,
} from './base';
import type { Entry, EntryBacklink, EntriesBatch, EntryRevision } from '../../types';
import { entryBatchParams, entryListParams, type EntryBatchPosition, type EntryListQuery } from './entryListQuery';
import type { components, paths } from '../../generated/openapi';

type CreateEntryRequestDto = components['schemas']['CreateEntryDto'];
type UpdateEntryRequestDto = components['schemas']['UpdateEntryDto'];
type UpdateEntryTaskRequestDto = components['schemas']['UpdateEntryTaskDto'];
type BulkOperationRequestDto = components['schemas']['BulkOperationDto'];
type EntriesListApiResponse = paths['/api/entries']['get']['responses'][200]['content']['application/json'];
type EntryDatesApiResponse = paths['/api/entries/dates']['get']['responses'][200]['content']['application/json'];
type CreateEntryApiResponse = paths['/api/entries']['post']['responses'][201]['content']['application/json'];
export type NavigateToFirstResponse = paths['/api/entries/first']['get']['responses'][200]['content']['application/json'];
export type NavigateByDateResponse = paths['/api/entries/by-date']['get']['responses'][200]['content']['application/json'];
type BulkOperationResponse = paths['/api/entries/bulk']['post']['responses'][200]['content']['application/json'];
export type RenameTagResponse = paths['/api/entries/tags/rename']['patch']['responses'][200]['content']['application/json'];
export type DeleteTagResponse = paths['/api/entries/tags']['delete']['responses'][200]['content']['application/json'];
export type TagUsage = components['schemas']['TagUsageDto'];

interface CreateEntryInput {
  text: string;
  /** Sent only when set. */
  title?: string | null;
  timeOfDay?: string | null;
  /** Sent only when set. */
  mood?: number | null;
  feelings?: string[];
  /** Sent only when set. */
  location?: CreateEntryRequestDto['location'];
  tags: string[];
  date: string;
  visibility: CreateEntryRequestDto['visibility'] | null;
  /** With `selected`, who it is shared with. */
  audience?: CreateEntryRequestDto['audience'];
  format?: CreateEntryRequestDto['format'];
  diaryId: number | null;
  /** Other diaries to show it in besides its home (ADR 0027), sent only when there are any. */
  alsoInDiaryIds?: number[];
  /** Seals the entry as a time capsule until this local date and hour, in the writer's time zone. */
  seal?: CreateEntryRequestDto['seal'] | null;
}

export const createEntriesService = (authFetch: AuthFetchFunction) => {
  /**
   * A batch of the journal list with its filters: from the start, after or before a cursor, or around an entry.
   * `notFound` when the filters leave out the entry to open around; null when the list could not be read.
   */
  const fetchEntries = async (
    params: EntryListQuery,
    limit: number,
    position: EntryBatchPosition = {},
  ): Promise<EntriesBatch | 'notFound' | null> => {
    try {
      const response = await authFetch(`/api/entries?${entryBatchParams(params, limit, position)}`);
      if (response.status === 404 && 'around' in position) {
        return 'notFound';
      }
      const data = await safeJsonParse<EntriesListApiResponse>(response);

      if (response.ok && data) {
        return {
          entries: (data.entries as Entry[]) || [],
          total: data.total ?? 0,
          offset: data.offset ?? 0,
          nextCursor: data.nextCursor ?? null,
          prevCursor: data.prevCursor ?? null,
          allTags: data.allTags || [],
        };
      }
      return null;
    } catch (error) {
      console.error('Error fetching entries:', error);
      return null;
    }
  };

  /** Fetch all entry dates. */
  const fetchEntryDates = async (): Promise<string[]> => {
    const data = await requestOptionalJson<EntryDatesApiResponse>(authFetch('/api/entries/dates'), 'Error fetching entry dates');
    return data?.dates || [];
  };

  /** Create a new entry. */
  const createEntry = async (entry: CreateEntryInput): Promise<{ success: boolean; entryId?: number; error?: string }> => {
    try {
      const payload: CreateEntryRequestDto = {
        text: entry.text,
        ...(entry.title ? { title: entry.title } : {}),
        ...(entry.timeOfDay ? { timeOfDay: entry.timeOfDay } : {}),
        ...(entry.mood ? { mood: entry.mood } : {}),
        ...(entry.feelings && entry.feelings.length > 0 ? { feelings: entry.feelings } : {}),
        ...(entry.location ? { location: entry.location } : {}),
        tags: entry.tags,
        date: entry.date,
        visibility: entry.visibility ?? 'private',
        ...(entry.visibility === 'selected' && entry.audience ? { audience: entry.audience } : {}),
        format: entry.format ?? 'plain',
        ...(entry.diaryId ? { diaryId: entry.diaryId } : {}),
        ...(entry.alsoInDiaryIds?.length ? { alsoInDiaryIds: entry.alsoInDiaryIds } : {}),
        ...(entry.seal ? { seal: entry.seal, visibility: 'private' as const } : {}),
      };

      const response = await authFetch('/api/entries', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      if (response.ok) {
        const data = await safeJsonParse<CreateEntryApiResponse>(response);
        return { success: true, entryId: data?.entryId };
      }
      return { success: false, error: await readApiErrorMessage(response, 'entrySaveFailed') };
    } catch (error) {
      console.error('Error saving entry:', error);
      return { success: false };
    }
  };

  /** Delete an entry. */
  const deleteEntry = (id: number): Promise<boolean> =>
    requestOk(authFetch(`/api/entries/${id}`, { method: 'DELETE' }), 'Error deleting entry');

  /** Update an entry. */
  const updateEntry = (id: number, data: UpdateEntryRequestDto): Promise<boolean> =>
    requestOk(authFetch(`/api/entries/${id}`, { method: 'PUT', body: JSON.stringify(data) }), 'Error updating entry');

  /** Toggle entry visibility. */
  const toggleVisibility = (id: number, visibility: 'public' | 'private'): Promise<boolean> =>
    requestOk(
      authFetch(`/api/entries/${id}/visibility`, { method: 'PATCH', body: JSON.stringify({ visibility }) }),
      'Error toggling visibility',
    );

  const bulkOperation = (
    ids: number[],
    action: BulkOperationRequestDto['action'],
    options?: Omit<BulkOperationRequestDto, 'ids' | 'action'>,
  ): Promise<BulkOperationResponse | null> =>
    requestOptionalJson<BulkOperationResponse>(
      authFetch('/api/entries/bulk', { method: 'POST', body: JSON.stringify({ ids, action, ...options }) }),
      'Error performing bulk operation',
    );

  /** The first entry of a year or month among the journal filters, to open the list around. */
  const navigateToFirst = async (
    year: number,
    month: number | null,
    filters: EntryListQuery,
  ): Promise<NavigateToFirstResponse | null> => {
    try {
      // A day filter has no say in which month to open, nor the order of search results (the API refuses both here)
      const params = entryListParams(filters);
      params.delete('date');
      params.delete('sort');
      params.set('year', year.toString());
      if (month) params.set('month', month.toString());

      const response = await authFetch(`/api/entries/first?${params}`);
      return safeJsonParse<NavigateToFirstResponse>(response);
    } catch (error) {
      console.error('Error navigating to first entry:', error);
      return null;
    }
  };

  /**
   * The entry a cross-reference names, by its date and same-day index, among the entries of `author` (another member
   * of a diary shared with the writer, `[[date#n@username]]`) or the writer's own.
   */
  const navigateByDate = async (
    date: string,
    index: number,
    author?: string | null,
  ): Promise<NavigateByDateResponse | null> => {
    try {
      const params = new URLSearchParams({ date, index: index.toString() });
      if (author) params.set('author', author);

      const response = await authFetch(`/api/entries/by-date?${params}`);
      return safeJsonParse<NavigateByDateResponse>(response);
    } catch (error) {
      console.error('Error navigating to entry:', error);
      return null;
    }
  };

  /** The entry a permalink names, which says who wrote it when it is in a diary shared with the writer. */
  const findEntry = async (id: number): Promise<NavigateByDateResponse | null> => {
    try {
      const response = await authFetch(`/api/entries/by-date?${new URLSearchParams({ id: String(id) })}`);
      return safeJsonParse<NavigateByDateResponse>(response);
    } catch (error) {
      console.error('Error finding entry:', error);
      return null;
    }
  };

  /** Fetch available years and months. */
  const fetchYearsMonths = async (): Promise<{ years: number[]; months: string[] }> => {
    try {
      const response = await authFetch('/api/entries/first');
      const data = await safeJsonParse<NavigateToFirstResponse>(response);
      return { years: data?.years || [], months: data?.months || [] };
    } catch (error) {
      console.error('Error fetching years/months:', error);
      return { years: [], months: [] };
    }
  };

  /** Toggle entry favorite status. */
  const toggleFavorite = (id: number, isFavorite: boolean): Promise<boolean> =>
    requestOk(
      authFetch(`/api/entries/${id}/favorite`, { method: 'PATCH', body: JSON.stringify({ isFavorite }) }),
      'Error toggling favorite',
    );

  /** Toggle entry archive status. */
  const toggleArchived = (id: number, isArchived: boolean): Promise<boolean> =>
    requestOk(
      authFetch(`/api/entries/${id}/archive`, { method: 'PATCH', body: JSON.stringify({ isArchived }) }),
      'Error toggling archive state',
    );

  /** Toggle entry pinned status. */
  const togglePinned = (id: number, isPinned: boolean): Promise<{ success: boolean; error?: string }> =>
    requestAction(
      authFetch(`/api/entries/${id}/pinned`, { method: 'PATCH', body: JSON.stringify({ isPinned }) }),
      'pinUpdateFailed',
      'Error toggling pinned state',
      { errorOnCatch: false },
    );

  /** Opens a sealed time capsule before its date. */
  const unsealEntry = (id: number): Promise<{ success: boolean; error?: string }> =>
    requestAction(
      authFetch(`/api/entries/${id}/unseal`, { method: 'POST' }),
      'timeCapsuleOpenFailed',
      'Error opening time capsule',
    );

  /**
   * Tick or untick the task list item on one line of a Markdown entry; with `text`, only while the task
   * there still reads that way (the open tasks list names its tasks so).
   */
  const setEntryTask = (
    id: number,
    line: number,
    checked: boolean,
    text?: string,
  ): Promise<{ success: boolean; error?: string }> => {
    const body: UpdateEntryTaskRequestDto = text === undefined ? { line, checked } : { line, checked, text };
    return requestAction(
      authFetch(`/api/entries/${id}/tasks`, { method: 'PATCH', body: JSON.stringify(body) }),
      'taskUpdateFailed',
      'Error updating task',
      { errorOnCatch: false },
    );
  };

  /** Fetch revision history for an entry. */
  const fetchEntryHistory = async (id: number): Promise<EntryRevision[]> =>
    (await requestOptionalJson<EntryRevision[]>(authFetch(`/api/entries/${id}/history`), 'Error fetching entry history')) ?? [];

  const fetchEntryBacklinks = async (id: number): Promise<EntryBacklink[]> => {
    const data = await requestOptionalJson<{ backlinks?: EntryBacklink[] }>(
      authFetch(`/api/entries/${id}/backlinks`),
      'Error fetching entry backlinks',
    );
    return data?.backlinks || [];
  };

  const deleteRevision = (entryId: number, revisionId: number): Promise<boolean> =>
    requestOk(authFetch(`/api/entries/${entryId}/history/${revisionId}`, { method: 'DELETE' }), 'Error deleting revision');

  /** Reorder entries within a single day. */
  const reorderEntries = (date: string, orderedIds: number[]): Promise<boolean> =>
    requestOk(
      authFetch('/api/entries/reorder', { method: 'PATCH', body: JSON.stringify({ date, orderedIds }) }),
      'Error reordering entries',
    );

  const renameTag = (oldTag: string, newTag: string): Promise<RenameTagResponse | null> =>
    requestOptionalJson<RenameTagResponse>(
      authFetch('/api/entries/tags/rename', { method: 'PATCH', body: JSON.stringify({ oldTag, newTag }) }),
      'Error renaming tag',
    );

  const fetchTagUsage = async (): Promise<TagUsage[] | null> => {
    const data = await requestOptionalJson<{ tags?: TagUsage[] }>(
      authFetch('/api/entries/tags'),
      'Error fetching tag usage',
    );
    return Array.isArray(data?.tags) ? data.tags : null;
  };

  const deleteTag = (tag: string): Promise<DeleteTagResponse | null> =>
    requestOptionalJson<DeleteTagResponse>(
      authFetch(`/api/entries/tags?tag=${encodeURIComponent(tag)}`, { method: 'DELETE' }),
      'Error deleting tag',
    );

  return {
    fetchEntries,
    fetchEntryDates,
    createEntry,
    deleteEntry,
    updateEntry,
    toggleVisibility,
    toggleFavorite,
    toggleArchived,
    togglePinned,
    unsealEntry,
    setEntryTask,
    bulkOperation,
    renameTag,
    fetchTagUsage,
    deleteTag,
    navigateToFirst,
    navigateByDate,
    findEntry,
    fetchYearsMonths,
    fetchEntryHistory,
    fetchEntryBacklinks,
    deleteRevision,
    reorderEntries,
  };
};

export type EntriesService = ReturnType<typeof createEntriesService>;
