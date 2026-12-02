import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { Diary, DiaryFormData, DiaryUpdateData } from '../types';
import type { DiaryDeletionChoice } from '../services/api';
import { useApiServices } from './useApiServices';
import { useSharedWithMeQuery } from '../components/SharedDiaries/useSharedDiaries';

const DIARIES_QUERY_KEY = ['app', 'diaries'] as const;
const EMPTY_DIARIES: Diary[] = [];

export const useDiaries = (isAuthenticated: boolean, suppressDefaultDiarySelection = false) => {
  const { diariesService } = useApiServices();
  const queryClient = useQueryClient();
  const [currentDiaryId, setCurrentDiaryId] = useState<number | null>(null);
  const hasInitializedDiarySelection = useRef(false);
  // Set in the same update as the default diary, so readers never see the list before it is picked
  const [defaultSelectionSettled, setDefaultSelectionSettled] = useState(false);

  const diariesQuery = useQuery({
    queryKey: DIARIES_QUERY_KEY,
    queryFn: async (): Promise<Diary[]> => {
      const data = await diariesService.fetchDiaries();
      return data ?? [];
    },
    enabled: isAuthenticated,
  });

  const diaries = diariesQuery.data ?? EMPTY_DIARIES;
  // The diaries other writers shared with the writer, which the journal shows after their own
  const { diaries: sharedDiaries, loaded: sharedDiariesLoaded } = useSharedWithMeQuery(isAuthenticated);
  const journalDiaries = useMemo<Diary[]>(
    () => (sharedDiaries.length > 0 ? [...diaries, ...sharedDiaries] : diaries),
    [diaries, sharedDiaries],
  );
  // Whether a diary is shared with the writer, theirs with a co-writer or another's; null until both lists are read
  const sharesADiary = diariesQuery.isFetched && sharedDiariesLoaded
    ? journalDiaries.some((diary) => (diary.coWriterCount ?? 0) > 0)
    : null;

  // The same between renders (the query's refetch is), so the AI actions that reload the diaries keep theirs
  const { refetch: refetchDiaries } = diariesQuery;
  const fetchDiaries = useCallback(async () => refetchDiaries(), [refetchDiaries]);

  useEffect(() => {
    if (isAuthenticated) {
      return;
    }

    hasInitializedDiarySelection.current = false;
    setDefaultSelectionSettled(false);
  }, [isAuthenticated]);

  useEffect(() => {
    if (hasInitializedDiarySelection.current) {
      return;
    }

    if (!diariesQuery.isFetched) {
      return;
    }

    setDefaultSelectionSettled(true);

    if (diaries.length === 0) {
      return;
    }

    hasInitializedDiarySelection.current = true;

    if (!suppressDefaultDiarySelection && currentDiaryId === null && diaries.length > 0) {
      const defaultDiary = diaries.find(d => d.isDefault);
      if (defaultDiary) setCurrentDiaryId(defaultDiary.id);
    }
  }, [currentDiaryId, diaries, diariesQuery.isFetched, suppressDefaultDiarySelection]);

  const handleCreateDiary = useCallback(async (diaryData: DiaryFormData) => {
    const result = await diariesService.createDiary(diaryData);
    if (!result.success) throw new Error(result.error);
    await queryClient.invalidateQueries({ queryKey: DIARIES_QUERY_KEY });
  }, [diariesService, queryClient]);

  const handleUpdateDiary = useCallback(async (id: number, diaryData: DiaryUpdateData) => {
    const result = await diariesService.updateDiary(id, diaryData);
    if (!result.success) throw new Error(result.error);
    queryClient.setQueryData<Diary[]>(DIARIES_QUERY_KEY, (previousDiaries = []) => (
      previousDiaries.map((diary) => (diary.id === id ? { ...diary, ...diaryData } : diary))
    ));
    await queryClient.invalidateQueries({ queryKey: DIARIES_QUERY_KEY });
  }, [diariesService, queryClient]);

  const handleDeleteDiary = useCallback(async (id: number, refreshEntries: () => void, alsoElsewhere?: DiaryDeletionChoice) => {
    const result = await diariesService.deleteDiary(id, alsoElsewhere);
    if (!result.success) throw new Error(result.error);
    if (currentDiaryId === id) {
      const defaultDiary = diaries.find(d => d.isDefault);
      setCurrentDiaryId(defaultDiary?.id || null);
    }
    await queryClient.invalidateQueries({ queryKey: DIARIES_QUERY_KEY });
    refreshEntries();
  }, [diariesService, currentDiaryId, diaries, queryClient]);

  const handleSetDefaultDiary = useCallback(async (id: number) => {
    const result = await diariesService.setDefaultDiary(id);
    if (!result.success) throw new Error(result.error);
    await queryClient.invalidateQueries({ queryKey: DIARIES_QUERY_KEY });
  }, [diariesService, queryClient]);

  const handleReorderDiaries = useCallback(async (orderedIds: number[]) => {
    const result = await diariesService.reorderDiaries(orderedIds);
    if (!result.success) throw new Error(result.error);
    await queryClient.invalidateQueries({ queryKey: DIARIES_QUERY_KEY });
  }, [diariesService, queryClient]);

  return {
    diaries,
    /** The writer's diaries, then those shared with them: the journal's diary tabs, composer and entries read these. */
    journalDiaries,
    sharesADiary,
    currentDiaryId,
    setCurrentDiaryId,
    /** False until the default diary has been picked (or there is none to pick), unless the route sets the diary. */
    diarySelectionReady: suppressDefaultDiarySelection || defaultSelectionSettled,
    fetchDiaries,
    handleCreateDiary,
    handleUpdateDiary,
    handleDeleteDiary,
    handleSetDefaultDiary,
    handleReorderDiaries,
  };
};