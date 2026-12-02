import { readApiErrorMessage, safeJsonParse } from './base';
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

export const createEntriesService = (authFetch: (url: string, options?: RequestInit) => Promise<Response>) => {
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

  /**
   * Fetch all entry dates
   */
  const fetchEntryDates = async (): Promise<string[]> => {
    try {
      const response = await authFetch('/api/entries/dates');
      const data = await safeJsonParse<EntryDatesApiResponse>(response);
      if (response.ok && data) {
        return data.dates || [];
      }
      return [];
    } catch (error) {
      console.error('Error fetching entry dates:', error);
      return [];
    }
  };

  /**
   * Create a new entry
   */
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
        body: JSON.stringify(payload)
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

  /**
   * Delete an entry
   */
  const deleteEntry = async (id: number): Promise<boolean> => {
    try {
      const response = await authFetch(`/api/entries/${id}`, { method: 'DELETE' });
      return response.ok;
    } catch (error) {
      console.error('Error deleting entry:', error);
      return false;
    }
  };

  /**
   * Update an entry
   */
  const updateEntry = async (
    id: number,
    data: UpdateEntryRequestDto
  ): Promise<boolean> => {
    try {
      const response = await authFetch(`/api/entries/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data)
      });
      return response.ok;
    } catch (error) {
      console.error('Error updating entry:', error);
      return false;
    }
  };

  /**
   * Toggle entry visibility
   */
  const toggleVisibility = async (id: number, visibility: 'public' | 'private'): Promise<boolean> => {
    try {
      const response = await authFetch(`/api/entries/${id}/visibility`, {
        method: 'PATCH',
        body: JSON.stringify({ visibility })
      });
      return response.ok;
    } catch (error) {
      console.error('Error toggling visibility:', error);
      return false;
    }
  };

  const bulkOperation = async (
    ids: number[],
    action: BulkOperationRequestDto['action'],
    options?: Omit<BulkOperationRequestDto, 'ids' | 'action'>
  ): Promise<BulkOperationResponse | null> => {
    try {
      const response = await authFetch('/api/entries/bulk', {
        method: 'POST',
        body: JSON.stringify({ ids, action, ...options })
      });
      if (!response.ok) return null;
      return safeJsonParse<BulkOperationResponse>(response);
    } catch (error) {
      console.error('Error performing bulk operation:', error);
      return null;
    }
  };

  /**
   * The first entry of a year or month among the journal filters, to open the list around
   */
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
   * of a diary shared with the writer, `[[date#n@username]]`) or the writer's own
   */
  const navigateByDate = async (
    date: string,
    index: number,
    author?: string | null,
  ): Promise<NavigateByDateResponse | null> => {
    try {
      const params = new URLSearchParams({
        date,
        index: index.toString(),
      });
      if (author) {
        params.set('author', author);
      }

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

  /**
   * Fetch available years and months
   */
  const fetchYearsMonths = async (): Promise<{ years: number[]; months: string[] }> => {
    try {
      const response = await authFetch('/api/entries/first');
      const data = await safeJsonParse<NavigateToFirstResponse>(response);
      return {
        years: data?.years || [],
        months: data?.months || []
      };
    } catch (error) {
      console.error('Error fetching years/months:', error);
      return { years: [], months: [] };
    }
  };

  /**
   * Toggle entry favorite status
   */
  const toggleFavorite = async (id: number, isFavorite: boolean): Promise<boolean> => {
    try {
      const response = await authFetch(`/api/entries/${id}/favorite`, {
        method: 'PATCH',
        body: JSON.stringify({ isFavorite })
      });
      return response.ok;
    } catch (error) {
      console.error('Error toggling favorite:', error);
      return false;
    }
  };

  /**
   * Toggle entry archive status
   */
  const toggleArchived = async (id: number, isArchived: boolean): Promise<boolean> => {
    try {
      const response = await authFetch(`/api/entries/${id}/archive`, {
        method: 'PATCH',
        body: JSON.stringify({ isArchived })
      });
      return response.ok;
    } catch (error) {
      console.error('Error toggling archive state:', error);
      return false;
    }
  };

  /**
   * Toggle entry pinned status
   */
  const togglePinned = async (id: number, isPinned: boolean): Promise<{ success: boolean; error?: string }> => {
    try {
      const response = await authFetch(`/api/entries/${id}/pinned`, {
        method: 'PATCH',
        body: JSON.stringify({ isPinned })
      });

      if (response.ok) {
        return { success: true };
      }

      return { success: false, error: await readApiErrorMessage(response, 'pinUpdateFailed') };
    } catch (error) {
      console.error('Error toggling pinned state:', error);
      return { success: false };
    }
  };

  /** Opens a sealed time capsule before its date. */
  const unsealEntry = async (id: number): Promise<{ success: boolean; error?: string }> => {
    try {
      const response = await authFetch(`/api/entries/${id}/unseal`, { method: 'POST' });
      return response.ok
        ? { success: true }
        : { success: false, error: await readApiErrorMessage(response, 'timeCapsuleOpenFailed') };
    } catch (error) {
      console.error('Error opening time capsule:', error);
      return { success: false, error: 'timeCapsuleOpenFailed' };
    }
  };

  /**
   * Tick or untick the task list item on one line of a Markdown entry; with `text`, only while the task
   * there still reads that way (the open tasks list names its tasks so)
   */
  const setEntryTask = async (id: number, line: number, checked: boolean, text?: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const body: UpdateEntryTaskRequestDto = text === undefined ? { line, checked } : { line, checked, text };
      const response = await authFetch(`/api/entries/${id}/tasks`, {
        method: 'PATCH',
        body: JSON.stringify(body)
      });

      if (response.ok) {
        return { success: true };
      }

      return { success: false, error: await readApiErrorMessage(response, 'taskUpdateFailed') };
    } catch (error) {
      console.error('Error updating task:', error);
      return { success: false };
    }
  };

  /**
   * Fetch revision history for an entry
   */
  const fetchEntryHistory = async (id: number): Promise<EntryRevision[]> => {
    try {
      const response = await authFetch(`/api/entries/${id}/history`);
      if (response.ok) {
        return await response.json();
      }
      return [];
    } catch (error) {
      console.error('Error fetching entry history:', error);
      return [];
    }
  };

  const fetchEntryBacklinks = async (id: number): Promise<EntryBacklink[]> => {
    try {
      const response = await authFetch(`/api/entries/${id}/backlinks`);
      const data = await safeJsonParse<{ backlinks?: EntryBacklink[] }>(response);
      if (response.ok && data) {
        return data.backlinks || [];
      }
      return [];
    } catch (error) {
      console.error('Error fetching entry backlinks:', error);
      return [];
    }
  };

  const deleteRevision = async (entryId: number, revisionId: number): Promise<boolean> => {
    try {
      const response = await authFetch(`/api/entries/${entryId}/history/${revisionId}`, {
        method: 'DELETE',
      });
      return response.ok;
    } catch (error) {
      console.error('Error deleting revision:', error);
      return false;
    }
  };

  /**
   * Reorder entries within a single day
   */
  const reorderEntries = async (date: string, orderedIds: number[]): Promise<boolean> => {
    try {
      const response = await authFetch('/api/entries/reorder', {
        method: 'PATCH',
        body: JSON.stringify({ date, orderedIds })
      });
      return response.ok;
    } catch (error) {
      console.error('Error reordering entries:', error);
      return false;
    }
  };

  const renameTag = async (oldTag: string, newTag: string): Promise<RenameTagResponse | null> => {
    try {
      const response = await authFetch('/api/entries/tags/rename', {
        method: 'PATCH',
        body: JSON.stringify({ oldTag, newTag })
      });
      if (!response.ok) {
        return null;
      }
      return safeJsonParse<RenameTagResponse>(response);
    } catch (error) {
      console.error('Error renaming tag:', error);
      return null;
    }
  };

  const fetchTagUsage = async (): Promise<TagUsage[] | null> => {
    try {
      const response = await authFetch('/api/entries/tags');
      const data = await safeJsonParse<{ tags?: TagUsage[] }>(response);
      if (!response.ok || !Array.isArray(data?.tags)) {
        return null;
      }
      return data.tags;
    } catch (error) {
      console.error('Error fetching tag usage:', error);
      return null;
    }
  };

  const deleteTag = async (tag: string): Promise<DeleteTagResponse | null> => {
    try {
      const response = await authFetch(`/api/entries/tags?tag=${encodeURIComponent(tag)}`, {
        method: 'DELETE',
      });
      if (!response.ok) {
        return null;
      }
      return safeJsonParse<DeleteTagResponse>(response);
    } catch (error) {
      console.error('Error deleting tag:', error);
      return null;
    }
  };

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
    reorderEntries
  };
};

export type EntriesService = ReturnType<typeof createEntriesService>;
