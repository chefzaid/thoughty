import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import { useAuth } from '../../contexts/AuthContext';
import {
  createRealtimeClient,
  realtimeUrl,
  tokenExpiresSoon,
  type RealtimeClientOptions,
} from '../../services/realtime/realtimeClient';
import { useFeatureFlag } from '../FeatureFlags/featureFlags';
import { refreshConversations } from '../Messages/messagesRealtime';
import { RealtimeContext, type RealtimeState } from './realtime';

/** Pushes that come this close together are read once (a group's burst, several tabs). */
export const REALTIME_COALESCE_MS = 250;

/**
 * The signed-in writer's real-time socket while public sharing (which messages belong to) is on and the session
 * is online: a push about a conversation reads its thread, the list, the unread count and the notifications
 * again at once, and polling slows down while the socket is open. Quiet mode only changes how those show.
 */
export default function RealtimeProvider({
  children,
  createSocket,
}: Readonly<{ children: ReactNode; createSocket?: RealtimeClientOptions['createSocket'] }>) {
  const { getAccessToken, refreshAccessToken, offline } = useAuth();
  const publicSharing = useFeatureFlag('publicSharing');
  const queryClient = useQueryClient();
  const [connected, setConnected] = useState(false);
  const listeners = useRef(new Set<() => void>());

  useEffect(() => {
    if (!publicSharing || offline) return undefined;
    let changed: Set<number> | 'all' | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const flush = () => {
      timer = undefined;
      if (changed === null) return;
      refreshConversations(queryClient, changed);
      changed = null;
      for (const listener of listeners.current) listener();
    };
    const client = createRealtimeClient({
      url: realtimeUrl(window.location),
      getToken: async (refresh) => {
        const token = getAccessToken();
        if (!token) return null;
        return refresh || tokenExpiresSoon(token) ? refreshAccessToken() : token;
      },
      onEvent: (event) => {
        changed = event.type === 'resync' || changed === 'all' ? 'all' : (changed ?? new Set()).add(event.conversationId);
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

  const subscribe = useCallback((listener: () => void) => {
    listeners.current.add(listener);
    return () => {
      listeners.current.delete(listener);
    };
  }, []);
  const value = useMemo<RealtimeState>(() => ({ connected, subscribe }), [connected, subscribe]);

  return <RealtimeContext value={value}>{children}</RealtimeContext>;
}
