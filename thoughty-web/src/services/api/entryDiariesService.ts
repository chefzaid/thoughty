import { requestJson, type AuthFetchFunction, type ServiceResult } from './base';
import type { components } from '../../generated/openapi';

export type EntryDiariesResult = components['schemas']['EntryDiariesResponseDto'];
export type BulkEntryDiariesResult = components['schemas']['BulkEntryDiariesResponseDto'];
export type BulkEntryDiariesAction = components['schemas']['BulkEntryDiariesDto']['action'];
/** How many of the writer's entries deleting a diary touches: only in it, and also in other diaries. */
export type DiaryDeletionPreview = components['schemas']['DiaryDeletionPreviewDto'];
type SetEntryDiariesRequest = components['schemas']['SetEntryDiariesDto'];
type BulkEntryDiariesRequest = components['schemas']['BulkEntryDiariesDto'];

const JSON_HEADERS = { 'Content-Type': 'application/json' };

/** The other diaries the writer's entries are shown in besides their home (ADR 0027). */
export const createEntryDiariesService = (authFetch: AuthFetchFunction) => ({
  /** Shows the entry in exactly these other diaries; its home is left out by the server. */
  set(entryId: number, diaryIds: number[]): Promise<ServiceResult<EntryDiariesResult>> {
    const body: SetEntryDiariesRequest = { diaryIds };
    return requestJson(
      authFetch(`/api/entries/${entryId}/diaries`, { method: 'PUT', headers: JSON_HEADERS, body: JSON.stringify(body) }),
      'alsoInSaveFailed',
    );
  },

  /** Shows many entries in one more diary, or takes them out of it. */
  bulk(ids: number[], diaryId: number, action: BulkEntryDiariesAction): Promise<ServiceResult<BulkEntryDiariesResult>> {
    const body: BulkEntryDiariesRequest = { ids, diaryId, action };
    return requestJson(
      authFetch('/api/entries/bulk/diaries', { method: 'POST', headers: JSON_HEADERS, body: JSON.stringify(body) }),
      'alsoInSaveFailed',
    );
  },

  /** What deleting the diary touches, asked before the writer chooses what becomes of their entries also elsewhere. */
  diaryDeletion(diaryId: number): Promise<ServiceResult<DiaryDeletionPreview>> {
    return requestJson(authFetch(`/api/diaries/${diaryId}/deletion`), 'diaryDeleteFailed');
  },
});

export type EntryDiariesService = ReturnType<typeof createEntryDiariesService>;
