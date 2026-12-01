import { useQueryClient, type QueryClient } from '@tanstack/react-query';

import type { Diary } from '../../types';
import type { SharedDiary } from '../../services/api';
import { JOURNAL_ENTRY_QUERY_KEYS } from '../../hooks/useEntriesState';
import { useRealtimeChanges } from '../Realtime/realtime';
import { diaryMembersKey, SHARED_DIARIES_QUERY_KEY } from './useSharedDiaries';

/** Whether a diary is shared with the writer, from the diaries already read. */
function sharesADiary(queryClient: QueryClient): boolean {
  const own = queryClient.getQueryData<Diary[]>(['app', 'diaries']) ?? [];
  const sharedWithMe = queryClient.getQueryData<SharedDiary[]>(SHARED_DIARIES_QUERY_KEY) ?? [];
  return sharedWithMe.length > 0 || own.some((diary) => (diary.coWriterCount ?? 0) > 0);
}

/**
 * Shared diaries in real time (ADR 0026): a push says only that an entry or a member of a diary shared with the
 * reader changed, `{"type":"diary","diaryId":N}`. Every journal view of the entries (the list as it is scrolled, the
 * calendar, the days, the years and months) reads them again through the API, as do the diaries and that diary's
 * members, so a co-writer's new, edited or deleted entry shows without reloading, and a diary the reader was removed
 * from leaves their tabs. After the socket (re)opens, a reader with a shared diary reads them again in case a push was
 * lost. It lives inside the real-time provider, in the signed-in layout.
 */
export function useSharedDiaryRealtime(): void {
  const queryClient = useQueryClient();
  useRealtimeChanges((changes) => {
    if (changes.diaries.size === 0 && !(changes.resync && sharesADiary(queryClient))) return;
    void queryClient.invalidateQueries({ queryKey: ['app', 'diaries'] });
    for (const diaryId of changes.diaries) {
      void queryClient.invalidateQueries({ queryKey: diaryMembersKey(diaryId) });
    }
    for (const queryKey of JOURNAL_ENTRY_QUERY_KEYS) {
      void queryClient.invalidateQueries({ queryKey });
    }
  });
}
