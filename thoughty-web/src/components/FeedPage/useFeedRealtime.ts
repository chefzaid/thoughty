import { useCallback, useState, type Dispatch, type SetStateAction } from 'react';

import type { FeedService, PublicFeedEntry } from '../../services/api';
import { useRealtimeChanges } from '../Realtime/realtime';

/**
 * Whether to offer the new entries of the writers the reader follows: a push said one of them published while the
 * feed shows a tab they appear in (`shown`). The entries are not loaded until the reader asks, so the page never
 * moves under them; the push says nothing more, and what loads is read through the feed's own route.
 */
export function useNewEntriesOffer(shown: boolean) {
  const [offered, setOffered] = useState(false);
  useRealtimeChanges((changes) => {
    if (changes.feed && shown) setOffered(true);
  });
  const clear = useCallback(() => setOffered(false), []);
  return { offered: offered && shown, clear };
}

/**
 * Reads one entry's like count and the reader's like again (after a push about its comments or likes) and puts
 * them on the entry shown; an entry the feed no longer shows stays as it is.
 */
export function useEntryLikesRefresh(feedService: FeedService, setEntries: Dispatch<SetStateAction<PublicFeedEntry[]>>) {
  return useCallback((entryId: number) => {
    void feedService.fetchPublicFeed('community', 1, 1, { entry: entryId }).then((result) => {
      const fresh = result.data?.entries.find((entry) => entry.id === entryId);
      if (!fresh) return;
      setEntries((current) => current.map((entry) => (
        entry.id === entryId ? { ...entry, likeCount: fresh.likeCount, liked: fresh.liked } : entry
      )));
    });
  }, [feedService, setEntries]);
}
