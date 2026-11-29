import { createContext, useContext, useEffect, useRef } from 'react';

/** How often what the socket keeps fresh is still read while it is connected, in case a push was missed. */
export const REALTIME_FALLBACK_POLL_MS = 5 * 60_000;

export interface RealtimeState {
  /** Whether the real-time socket is open: pushes arrive, so polling can slow down. */
  readonly connected: boolean;
  /** Calls `listener` when one of the writer's conversations changed; answers how to stop. */
  readonly subscribe: (listener: () => void) => () => void;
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

/** Calls `listener` (the latest one given) whenever one of the writer's conversations changed. */
export function useRealtimeChanges(listener: () => void): void {
  const { subscribe } = useContext(RealtimeContext);
  const latest = useRef(listener);
  useEffect(() => {
    latest.current = listener;
  });
  useEffect(() => subscribe(() => latest.current()), [subscribe]);
}
