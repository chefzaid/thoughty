import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import { useAuth } from '../../contexts/AuthContext';
import {
  createRealtimeClient,
  realtimeUrl,
  tokenExpiresSoon,
  type RealtimeClientOptions,
  type RealtimeEvent,
} from '../../services/realtime/realtimeClient';
import { useFeatureFlag } from '../FeatureFlags/featureFlags';
import { refreshConversations } from '../Messages/messagesRealtime';
import { RealtimeContext, type RealtimeChanges, type RealtimeState } from './realtime';

/** Pushes that come this close together are read once (a group's burst, several tabs). */
export const REALTIME_COALESCE_MS = 250;

interface PendingChanges extends RealtimeChanges {
  readonly conversations: Set<number>;
  readonly entries: Set<number>;
  readonly diaries: Set<number>;
}

const noChanges = (): PendingChanges => ({
  resync: false,
  conversations: new Set(),
  activity: false,
  entries: new Set(),
  feed: false,
  diaries: new Set(),
});

/** Adds one push to the burst being gathered. */
function addChange(changes: PendingChanges, event: RealtimeEvent): PendingChanges {
  switch (event.type) {
    case 'conversation':
      changes.conversations.add(event.conversationId);
      return changes;
    case 'entry':
      changes.entries.add(event.entryId);
      return changes;
    case 'diary':
      changes.diaries.add(event.diaryId);
      return changes;
    default:
      return { ...changes, [event.type]: true };
  }
}

/**
 * The signed-in writer's real-time socket while public sharing (which messages and public entries belong to) is
 * on and the session is online: a push about a conversation reads its thread, the list and the unread count again
 * at once, and each listener (the bell, an open entry's comments, the feed) reads what it shows; polling slows down
 * while the socket is open. Quiet mode only changes how those show.
 */
export default function RealtimeProvider({
  children,
  createSocket,
}: Readonly<{ children: ReactNode; createSocket?: RealtimeClientOptions['createSocket'] }>) {
  const { getAccessToken, refreshAccessToken, offline } = useAuth();
  const publicSharing = useFeatureFlag('publicSharing');
  const queryClient = useQueryClient();
  const [connected, setConnected] = useState(false);
  const listeners = useRef(new Set<(changes: RealtimeChanges) => void>());

  useEffect(() => {
    if (!publicSharing || offline) return undefined;
    let changes: PendingChanges | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const flush = () => {
      timer = undefined;
      if (changes === null) return;
      const burst = changes;
      changes = null;
      if (burst.resync) refreshConversations(queryClient, 'all');
      else if (burst.conversations.size > 0) refreshConversations(queryClient, burst.conversations);
      for (const listener of listeners.current) listener(burst);
    };
    const client = createRealtimeClient({
      url: realtimeUrl(window.location),
      getToken: async (refresh) => {
        const token = getAccessToken();
        if (!token) return null;
        return refresh || tokenExpiresSoon(token) ? refreshAccessToken() : token;
      },
      onEvent: (event) => {
        changes = addChange(changes ?? noChanges(), event);
        timer ??= setTimeout(flush, REALTIME_COALESCE_MS);
      },
      onConnectedChange: setConnected,
      createSocket,
    });
    client.start();
    return () => {
      client.stop();
      clearTimeout(timer);
      setConnected(false);
    };
  }, [createSocket, getAccessToken, offline, publicSharing, queryClient, refreshAccessToken]);

  const subscribe = useCallback((listener: (changes: RealtimeChanges) => void) => {
    listeners.current.add(listener);
    return () => {
      listeners.current.delete(listener);
    };
  }, []);
  const value = useMemo<RealtimeState>(() => ({ connected, subscribe }), [connected, subscribe]);

  return <RealtimeContext value={value}>{children}</RealtimeContext>;
}
