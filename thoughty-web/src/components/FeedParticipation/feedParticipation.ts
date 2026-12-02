import { createContext, useContext } from 'react';
import type { FeedParticipationState } from '../../services/api/feedService';
import { useFeatureFlag } from '../FeatureFlags/featureFlags';

/** Share in the public feed as last read or saved (ADR 0028), and how a saved answer replaces it. */
export interface FeedParticipation {
  /** On for every account until the writer turns it off; on while it loads or cannot be read. */
  readonly enabled: boolean;
  readonly update: (state: FeedParticipationState) => void;
}

const ALWAYS_ON: FeedParticipation = { enabled: true, update: () => undefined };

export const FeedParticipationContext = createContext<FeedParticipation>(ALWAYS_ON);

/** The writer's Share in the public feed switch; outside the signed-in app, on. */
export function useFeedParticipation(): FeedParticipation {
  return useContext(FeedParticipationContext);
}

/**
 * Whether the writer may make an entry, a bulk change or a diary's default public: sharing is on for the server and
 * the writer shares in the public feed. Sharing with selected people only needs sharing on. Hiding the choice is
 * for the writer's sake: the API refuses it on its own (`403 PUBLIC_FEED_OFF`).
 */
export function usePublicEntries(): boolean {
  const publicSharing = useFeatureFlag('publicSharing');
  const { enabled } = useFeedParticipation();
  return publicSharing && enabled;
}
