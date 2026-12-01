import { createContext, useContext, useEffect, useRef } from 'react';

/** How often what the socket keeps fresh is still read while it is connected, in case a push was missed. */
export const REALTIME_FALLBACK_POLL_MS = 5 * 60_000;

/** What a burst of pushes said changed; each listener reads again only what it shows. */
export interface RealtimeChanges {
  /** Everything may have: the socket (re)opened, or the server missed events. */
  readonly resync: boolean;
  readonly conversations: ReadonlySet<number>;
  /** The writer's notifications (a like, a comment, a follow or a request to). */
  readonly activity: boolean;
  /** Public entries whose comments or likes changed. */
  readonly entries: ReadonlySet<number>;
  /** A writer the reader follows published a public entry. */
  readonly feed: boolean;
  /** Diaries shared with the reader whose entries or members changed. */
  readonly diaries: ReadonlySet<number>;
}

export interface RealtimeState {
  /** Whether the real-time socket is open: pushes arrive, so polling can slow down. */
  readonly connected: boolean;
  /** Calls `listener` with each burst of changes; answers how to stop. */
  readonly subscribe: (listener: (changes: RealtimeChanges) => void) => () => void;
}

/** Outside the signed-in app, or without the socket, nothing is pushed and everything polls as before. */
export const RealtimeContext = createContext<RealtimeState>({
  connected: false,
  subscribe: () => () => undefined,
});

/**
 * How often to read something again that the socket also pushes: `pollMs` while it is closed, every five
 * minutes at most while it is open.
 */
export function useRealtimePollInterval(pollMs: number): number {
  return useContext(RealtimeContext).connected ? Math.max(pollMs, REALTIME_FALLBACK_POLL_MS) : pollMs;
}

/** Whether pushes arrive. */
export function useRealtimeConnected(): boolean {
  return useContext(RealtimeContext).connected;
}

/** Calls `listener` (the latest one given) with each burst of changes the socket pushed. */
export function useRealtimeChanges(listener: (changes: RealtimeChanges) => void): void {
  const { subscribe } = useContext(RealtimeContext);
  const latest = useRef(listener);
  useEffect(() => {
    latest.current = listener;
  });
  useEffect(() => subscribe((changes) => latest.current(changes)), [subscribe]);
}
