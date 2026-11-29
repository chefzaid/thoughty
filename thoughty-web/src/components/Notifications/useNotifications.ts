import { useCallback, useEffect, useRef, useState } from 'react';

import { useAuthenticatedService } from '../../hooks/useAuthenticatedService';
import { createNotificationsService, type AppNotification } from '../../services/api';
import { useRealtimeChanges, useRealtimePollInterval } from '../Realtime/realtime';

/** How often the count of new notifications is read again while the page is in front without the real-time socket. */
export const NOTIFICATIONS_POLL_MS = 60_000;

export interface NotificationsState {
  /** How many notifications came since they were last opened. */
  readonly unreadCount: number;
  /** The list as last loaded, each marked new or not as it was when loaded; null before the first load. */
  readonly notifications: readonly AppNotification[] | null;
  readonly loading: boolean;
  /** A translation key when the list could not be loaded. */
  readonly error: string | null;
  /** Loads the list, then marks everything read, which clears the count. */
  readonly load: () => Promise<void>;
}

/**
 * The writer's notifications: the count of new ones, read when the page opens, when a push says someone liked,
 * commented on or followed, or a conversation changed (unread messages are notifications too), every minute while it is in front without the real-time socket
 * (every five minutes with it) and again when it comes back to the front, and the list, loaded when opened.
 */
export function useNotifications(): NotificationsState {
  const service = useAuthenticatedService(createNotificationsService);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState<readonly AppNotification[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mountedRef = useRef(true);
  /** Grows with every load, so a count read before a load answers cannot bring the cleared count back. */
  const loadsRef = useRef(0);
  /** Set from a load's start until its mark-read has answered: a count read meanwhile would bring back the old one. */
  const loadingRef = useRef(false);
  const pollMs = useRealtimePollInterval(NOTIFICATIONS_POLL_MS);

  const refresh = useCallback(() => {
    if (document.visibilityState !== 'visible' || loadingRef.current) return;
    const loads = loadsRef.current;
    void service.countUnread().then((result) => {
      if (mountedRef.current && result.data && loads === loadsRef.current) setUnreadCount(result.data.unreadCount);
    });
  }, [service]);
  // Unread messages are notifications too
  useRealtimeChanges((changes) => {
    if (changes.resync || changes.activity || changes.conversations.size > 0) refresh();
  });

  useEffect(() => {
    mountedRef.current = true;
    refresh();
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('focus', refresh);
    return () => {
      mountedRef.current = false;
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('focus', refresh);
    };
  }, [refresh]);

  // Its own effect: the socket opening or closing changes how often, without reading the count again
  useEffect(() => {
    const timer = window.setInterval(refresh, pollMs);
    return () => window.clearInterval(timer);
  }, [pollMs, refresh]);

  const load = useCallback(async () => {
    loadsRef.current += 1;
    loadingRef.current = true;
    setLoading(true);
    setError(null);
    try {
      const result = await service.list();
      if (!mountedRef.current) return;
      setLoading(false);
      if (!result.data) {
        setError(result.error ?? 'notificationsLoadError');
        return;
      }
      setNotifications(result.data.notifications);
      setUnreadCount(0);
      if (result.data.unreadCount > 0) await service.markRead();
    } finally {
      loadingRef.current = false;
    }
  }, [service]);

  return { unreadCount, notifications, loading, error, load };
}
