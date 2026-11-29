import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';

import type { FeedService, PublicFeedEntry } from '../../services/api';
import { useRealtimeChanges, useRealtimePollInterval } from '../Realtime/realtime';

/** How often the feed checks for entries a push may have missed while the socket is closed (every five minutes while open). */
export const FEED_NEW_ENTRIES_POLL_MS = 60_000;

const publishedAt = (entry: Pick<PublicFeedEntry, 'createdAt'>) => Date.parse(entry.createdAt);

/**
 * Whether to offer the new entries of the writers the reader follows while the feed shows a tab they appear in
 * (`shown`): a push said one of them published, or, after a `resync` (the socket opened again, or the server
 * missed events) and on a slow poll, the newest entry of the Following tab is newer than the newest one shown,
 * so a push lost meanwhile is offered too. `entries` is what the feed shows, null until its first page has loaded:
 * a check asked for before then (the `resync` of a socket that opened first, or one landing in the commit that
 * shows the page, before this hook has seen it) runs once the page shows, against it, so the first load is never
 * offered but an entry published while it loaded is. The entries are not loaded until the reader asks, so the page
 * never moves under them; what loads is read through the feed's own route.
 */
export function useNewEntriesOffer(feedService: FeedService, shown: boolean, entries: readonly PublicFeedEntry[] | null) {
  const [offered, setOffered] = useState(false);
  const latest = useRef({ shown, entries, offered });
  useEffect(() => {
    latest.current = { shown, entries, offered };
  });
  /** A check was asked for while the shown entries were not known yet. */
  const pending = useRef(false);
  const pollMs = useRealtimePollInterval(FEED_NEW_ENTRIES_POLL_MS);

  /** Reads the Following tab's newest entry (one, the cheapest page) and offers it when nothing shown is as new. */
  const check = useCallback(() => {
    const { shown: checking, entries: before, offered: already } = latest.current;
    if (before === null) {
      pending.current = true;
      return;
    }
    if (!checking || already || document.visibilityState !== 'visible') return;
    void feedService.fetchPublicFeed('following', 1, 1).then((result) => {
      const newest = result.data?.entries[0];
      // Read against what shows by then: the tab, a reload or a filter may have changed meanwhile
      const now = latest.current;
      if (!newest || !now.shown || now.entries === null) return;
      const top = now.entries[0];
      if (!now.entries.some((entry) => entry.id === newest.id) && (!top || publishedAt(newest) > publishedAt(top))) {
        setOffered(true);
      }
    });
  }, [feedService]);

  // After the effect above, so the check reads the entries this commit shows
  const known = entries !== null;
  useEffect(() => {
    if (!known || !pending.current) return;
    pending.current = false;
    check();
  }, [known, check]);

  useRealtimeChanges((changes) => {
    if (changes.feed && shown) setOffered(true);
    else if (changes.resync) check();
  });
  useEffect(() => {
    const timer = window.setInterval(check, pollMs);
    return () => window.clearInterval(timer);
  }, [check, pollMs]);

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
