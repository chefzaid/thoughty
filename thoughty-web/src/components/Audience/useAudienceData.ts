import { useQuery } from '@tanstack/react-query';

import { useAuthenticatedService } from '../../hooks/useAuthenticatedService';
import { useFeedService } from '../../hooks/useFeedService';
import { createAudiencesService, unwrapServiceResult, type FollowedUser, type ReaderList } from '../../services/api';

export const READER_LISTS_QUERY_KEY = ['readerLists'] as const;
export const APPROVED_FOLLOWERS_QUERY_KEY = ['follows', 'approved'] as const;
export const entryAudienceQueryKey = (entryId: number) => ['entryAudience', entryId] as const;

export function useAudiencesService() {
  return useAuthenticatedService(createAudiencesService);
}

/** The writer's lists of approved followers, by name. */
export function useReaderLists(enabled = true) {
  const service = useAudiencesService();
  return useQuery({
    queryKey: READER_LISTS_QUERY_KEY,
    enabled,
    queryFn: async (): Promise<ReaderList[]> =>
      unwrapServiceResult(await service.fetchReaderLists(), 'readerListsLoadError').lists,
  });
}

/** The writer's approved followers, by name: the only people an entry or a list can be shared with. */
export function useApprovedFollowers(enabled = true) {
  const feedService = useFeedService();
  return useQuery({
    queryKey: APPROVED_FOLLOWERS_QUERY_KEY,
    enabled,
    queryFn: async (): Promise<FollowedUser[]> => {
      const data = unwrapServiceResult(await feedService.fetchFollows(), 'followsLoadError');
      return [...data.followers].sort((left, right) => left.username.localeCompare(right.username));
    },
  });
}

/** Who the writer's entry is shared with now; nothing is asked without an entry. */
export function useEntryAudience(entryId: number | null) {
  const service = useAudiencesService();
  return useQuery({
    queryKey: entryAudienceQueryKey(entryId ?? 0),
    enabled: entryId !== null,
    queryFn: async () => unwrapServiceResult(await service.fetchEntryAudience(entryId ?? 0), 'audienceLoadError'),
  });
}
