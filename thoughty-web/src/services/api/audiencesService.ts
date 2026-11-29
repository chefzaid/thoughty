import { requestJson, type AuthFetchFunction, type ServiceResult } from './base';
import type { components } from '../../generated/openapi';

/** Who an entry shared with selected people is for: approved followers one by one, and lists. */
export type EntryAudienceInput = components['schemas']['EntryAudienceInputDto'];
/** Who an entry is shared with, as its writer alone sees it. */
export type EntryAudience = components['schemas']['EntryAudienceDto'];
export type ReaderList = components['schemas']['ReaderListDto'];
export type ReaderListDraft = components['schemas']['SaveReaderListDto'];
export type EntryVisibility = components['schemas']['UpdateVisibilityDto']['visibility'];

const JSON_HEADERS = { 'Content-Type': 'application/json' };

/**
 * Entries shared with selected people: who an entry is for, changing its visibility with its readers, and the
 * writer's lists of approved followers. Errors are translation keys, or the API's coded reason.
 */
export const createAudiencesService = (authFetch: AuthFetchFunction) => ({
  fetchEntryAudience(entryId: number): Promise<ServiceResult<EntryAudience>> {
    return requestJson(authFetch(`/api/entries/${entryId}/audience`), 'audienceLoadError');
  },

  /** Makes the entry private, public, or shared with the people and lists in `audience`. */
  setEntryVisibility(
    entryId: number,
    visibility: EntryVisibility,
    audience?: EntryAudienceInput,
  ): Promise<ServiceResult<{ success: boolean }>> {
    return requestJson(
      authFetch(`/api/entries/${entryId}/visibility`, {
        method: 'PATCH',
        headers: JSON_HEADERS,
        body: JSON.stringify(audience ? { visibility, audience } : { visibility }),
      }),
      'audienceSaveError',
    );
  },

  fetchReaderLists(): Promise<ServiceResult<{ lists: ReaderList[] }>> {
    return requestJson(authFetch('/api/reader-lists'), 'readerListsLoadError');
  },

  createReaderList(draft: ReaderListDraft): Promise<ServiceResult<ReaderList>> {
    return requestJson(
      authFetch('/api/reader-lists', { method: 'POST', headers: JSON_HEADERS, body: JSON.stringify(draft) }),
      'readerListSaveError',
    );
  },

  /** Renames the list and sets its members; the entries shared with it follow at once. */
  updateReaderList(id: number, draft: ReaderListDraft): Promise<ServiceResult<ReaderList>> {
    return requestJson(
      authFetch(`/api/reader-lists/${id}`, { method: 'PUT', headers: JSON_HEADERS, body: JSON.stringify(draft) }),
      'readerListSaveError',
    );
  },

  deleteReaderList(id: number): Promise<ServiceResult<{ success: boolean }>> {
    return requestJson(authFetch(`/api/reader-lists/${id}`, { method: 'DELETE' }), 'readerListDeleteError');
  },
});

export type AudiencesService = ReturnType<typeof createAudiencesService>;
