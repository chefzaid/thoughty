import { useCallback, useContext, useMemo, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '../../contexts/AuthContext';
import { useFeedService } from '../../hooks/useFeedService';
import type { FeedParticipationState } from '../../services/api/feedService';
import { FeatureFlagsContext } from '../FeatureFlags/featureFlags';
import { FeedParticipationContext } from './feedParticipation';

export const FEED_PARTICIPATION_QUERY_KEY = ['account', 'feed-participation'] as const;

/**
 * Reads Share in the public feed once for the signed-in app once the flags say sharing is on (not while they load,
 * when the API would refuse the read with sharing off), and gives it to
 * `useFeedParticipation` and `usePublicEntries`. Until it is read, or when it cannot be, it counts as on, as it is
 * for every account that never turned it off; the API refuses a public entry on its own.
 */
export function FeedParticipationProvider({ children }: { readonly children: ReactNode }) {
  const { isAuthenticated } = useAuth();
  const publicSharing = useContext(FeatureFlagsContext).publicSharing === true;
  const feedService = useFeedService();
  const queryClient = useQueryClient();
  const { data } = useQuery({
    queryKey: FEED_PARTICIPATION_QUERY_KEY,
    queryFn: async () => {
      const { data: state } = await feedService.fetchFeedParticipation();
      if (!state) throw new Error('publicFeedLoadError');
      return state;
    },
    enabled: isAuthenticated && publicSharing,
  });
  const update = useCallback(
    (state: FeedParticipationState) => queryClient.setQueryData(FEED_PARTICIPATION_QUERY_KEY, state),
    [queryClient],
  );
  const value = useMemo(() => ({ enabled: data?.enabled !== false, update }), [data?.enabled, update]);

  return <FeedParticipationContext.Provider value={value}>{children}</FeedParticipationContext.Provider>;
}
