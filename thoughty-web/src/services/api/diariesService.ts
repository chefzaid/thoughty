import { requestAction, requestOptionalJson, type AuthFetchFunction } from './base';
import type { Diary, DiaryFormData, DiaryUpdateData } from '../../types';

/** Whether the writer's entries only in a deleted diary move to their default diary (`move`) or go to the recycle bin (`bin`). */
export type DiaryOnlyHereChoice = 'move' | 'bin';
/** Whether the writer's entries also in other diaries stay there (`keep`) or go to the recycle bin (`delete`). */
export type DiaryDeletionChoice = 'keep' | 'delete';
/** The writer's answers on deleting a diary (ADR 0027); the server needs each one while there are entries of its kind. */
export interface DiaryDeletionChoices {
  readonly onlyHere?: DiaryOnlyHereChoice;
  readonly alsoElsewhere?: DiaryDeletionChoice;
}

export const createDiariesService = (authFetch: AuthFetchFunction) => {
  /** Fetch all diaries. */
  const fetchDiaries = async (): Promise<Diary[]> => {
    const data = await requestOptionalJson<Diary[]>(authFetch('/api/diaries'), 'Error fetching diaries');
    return Array.isArray(data) ? data : [];
  };

  /** Create a new diary. */
  const createDiary = (diaryData: DiaryFormData): Promise<{ success: boolean; error?: string }> =>
    requestAction(
      authFetch('/api/diaries', { method: 'POST', body: JSON.stringify(diaryData) }),
      'diaryCreateFailed',
      'Error creating diary',
    );

  /** Update a diary. */
  const updateDiary = (id: number, diaryData: DiaryUpdateData): Promise<{ success: boolean; error?: string }> =>
    requestAction(
      authFetch(`/api/diaries/${id}`, { method: 'PUT', body: JSON.stringify(diaryData) }),
      'diaryUpdateFailed',
      'Error updating diary',
    );

  /** Delete a diary; `choices` say what becomes of the writer's entries only in it and of those also in other diaries. */
  const deleteDiary = (id: number, choices: DiaryDeletionChoices = {}): Promise<{ success: boolean; error?: string }> => {
    const query = new URLSearchParams();
    if (choices.onlyHere) query.set('onlyHere', choices.onlyHere);
    if (choices.alsoElsewhere) query.set('alsoElsewhere', choices.alsoElsewhere);
    const search = query.toString();
    return requestAction(
      authFetch(search ? `/api/diaries/${id}?${search}` : `/api/diaries/${id}`, { method: 'DELETE' }),
      'diaryDeleteFailed',
      'Error deleting diary',
    );
  };

  /** Set a diary as default. */
  const setDefaultDiary = (id: number): Promise<{ success: boolean; error?: string }> =>
    requestAction(
      authFetch(`/api/diaries/${id}/default`, { method: 'PATCH' }),
      'diarySetDefaultFailed',
      'Error setting default diary',
    );

  /** Reorder diaries. */
  const reorderDiaries = (orderedIds: number[]): Promise<{ success: boolean; error?: string }> =>
    requestAction(
      authFetch('/api/diaries/reorder', { method: 'PATCH', body: JSON.stringify({ orderedIds }) }),
      'diaryReorderFailed',
      'Error reordering diaries',
    );

  return {
    fetchDiaries,
    createDiary,
    updateDiary,
    deleteDiary,
    setDefaultDiary,
    reorderDiaries,
  };
};

export type DiariesService = ReturnType<typeof createDiariesService>;
