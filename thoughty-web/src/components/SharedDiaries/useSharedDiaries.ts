import { useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuthenticatedService } from '../../hooks/useAuthenticatedService';
import { createSharedDiariesService, type DiaryMembers, type ServiceResult, type SharedDiary } from '../../services/api';
import { useFeatureFlag } from '../FeatureFlags/featureFlags';
import { JOURNAL_ENTRY_QUERY_KEYS } from '../../hooks/useEntriesState';

/** Under the diaries' own key, so whatever reads the diaries again reads these too. */
export const SHARED_DIARIES_QUERY_KEY = ['app', 'diaries', 'shared'] as const;
export const DIARY_INVITES_QUERY_KEY = ['diary-invites'] as const;
export const diaryMembersKey = (diaryId: number) => ['diary-members', diaryId] as const;

const NO_SHARED_DIARIES: SharedDiary[] = [];

/** Resolves to null once done, or to the translation key of why it was not. */
type Outcome = Promise<string | null>;

/**
 * The diaries other writers shared with the reader, while shared diaries are on (none otherwise), and whether they
 * have been read (always, while shared diaries are off).
 */
export function useSharedWithMeQuery(isAuthenticated: boolean): { diaries: SharedDiary[]; loaded: boolean } {
  const service = useAuthenticatedService(createSharedDiariesService);
  const sharedOn = useFeatureFlag('sharedDiaries');
  const query = useQuery({
    queryKey: SHARED_DIARIES_QUERY_KEY,
    queryFn: async () => (await service.sharedWithMe()).data ?? NO_SHARED_DIARIES,
    enabled: isAuthenticated && sharedOn,
  });
  return sharedOn
    ? { diaries: query.data ?? NO_SHARED_DIARIES, loaded: query.isFetched }
    : { diaries: NO_SHARED_DIARIES, loaded: true };
}

/** The diaries other writers shared with the reader, while shared diaries are on; none otherwise. */
export function useSharedWithMe(isAuthenticated: boolean): SharedDiary[] {
  return useSharedWithMeQuery(isAuthenticated).diaries;
}

/** The invites waiting for the reader's answer. */
export function useDiaryInvites(enabled = true) {
  const service = useAuthenticatedService(createSharedDiariesService);
  return useQuery({
    queryKey: DIARY_INVITES_QUERY_KEY,
    queryFn: async () => {
      const result = await service.invites();
      if (!result.data) throw new Error(result.error ?? 'sharedDiariesLoadError');
      return result.data.invites;
    },
    enabled,
  });
}

/** A diary's members and pending invites, for its owner and its co-writers. */
export function useDiaryMembers(diaryId: number) {
  const service = useAuthenticatedService(createSharedDiariesService);
  return useQuery({
    queryKey: diaryMembersKey(diaryId),
    queryFn: async () => {
      const result = await service.members(diaryId);
      if (!result.data) throw new Error(result.error ?? 'sharedDiariesLoadError');
      return result.data;
    },
  });
}

/**
 * What the reader does about shared diaries: invite a writer, cancel an invite or remove a member (the owner), leave
 * (a co-writer), accept or decline an invite. Each reads again what it changed: the diaries, the members, the
 * invites, and the journal's entries, which a diary joined or left changes.
 */
export function useSharedDiaryActions() {
  const service = useAuthenticatedService(createSharedDiariesService);
  const queryClient = useQueryClient();

  const refresh = useCallback(async (diaryId: number) => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['app', 'diaries'] }),
      queryClient.invalidateQueries({ queryKey: diaryMembersKey(diaryId) }),
      queryClient.invalidateQueries({ queryKey: DIARY_INVITES_QUERY_KEY }),
      ...JOURNAL_ENTRY_QUERY_KEYS.map((queryKey) => queryClient.invalidateQueries({ queryKey })),
    ]);
  }, [queryClient]);

  const run = useCallback(async <T,>(diaryId: number, request: Promise<ServiceResult<T>>, fallback: string): Outcome => {
    const result = await request;
    if (!result.data) return result.error ?? fallback;
    if (isMembers(result.data)) queryClient.setQueryData(diaryMembersKey(diaryId), result.data);
    await refresh(diaryId);
    return null;
  }, [queryClient, refresh]);

  return {
    invite: useCallback((diaryId: number, userId: number) => run(diaryId, service.invite(diaryId, userId), 'sharedDiaryInviteError'), [run, service]),
    remove: useCallback((diaryId: number, userId: number) => run(diaryId, service.remove(diaryId, userId), 'sharedDiaryRemoveError'), [run, service]),
    leave: useCallback((diaryId: number) => run(diaryId, service.leave(diaryId), 'sharedDiaryLeaveError'), [run, service]),
    accept: useCallback((diaryId: number) => run(diaryId, service.accept(diaryId), 'sharedDiaryAnswerError'), [run, service]),
    decline: useCallback((diaryId: number) => run(diaryId, service.decline(diaryId), 'sharedDiaryAnswerError'), [run, service]),
  };
}

function isMembers(data: unknown): data is DiaryMembers {
  return typeof data === 'object' && data !== null && 'members' in data;
}
