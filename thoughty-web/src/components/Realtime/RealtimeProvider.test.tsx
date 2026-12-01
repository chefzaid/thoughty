import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import { act, render, renderHook, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { withFeatureFlags } from '../../test/featureFlags';
import { createTestQueryClient } from '../../test/queryClient';
import { CONVERSATIONS_QUERY_KEY, threadKey, UNREAD_MESSAGES_QUERY_KEY } from '../Messages/useMessages';
import { MESSAGE_REQUESTS_QUERY_KEY } from '../Messages/useMessageRequests';
import RealtimeProvider, { REALTIME_COALESCE_MS } from './RealtimeProvider';
import { REALTIME_FALLBACK_POLL_MS, useRealtimeChanges, useRealtimeConnected, useRealtimePollInterval } from './realtime';

const auth = {
  getAccessToken: vi.fn<() => string | null>(),
  refreshAccessToken: vi.fn<() => Promise<string | null>>(),
  offline: false,
};

vi.mock('../../contexts/AuthContext', () => ({ useAuth: () => auth }));

class FakeSocket {
  onopen: (() => void) | null = null;
  onmessage: ((event: { data: unknown }) => void) | null = null;
  onclose: ((event: { code: number }) => void) | null = null;
  onerror: (() => void) | null = null;
  readonly close = vi.fn();
  readonly send = vi.fn();

  constructor(readonly protocols: string[]) {}
}

const jwtExpiringIn = (seconds: number) =>
  `header.${btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + seconds }))}.signature`;

describe('RealtimeProvider', () => {
  let sockets: FakeSocket[];
  let queryClient: QueryClient;
  const createSocket = vi.fn((_url: string, protocols: string[]) => {
    const socket = new FakeSocket(protocols);
    sockets.push(socket);
    return socket as unknown as WebSocket;
  });

  const wrapper = (flags = {}) => {
    const Flags = withFeatureFlags(flags);
    return function Wrapper({ children }: Readonly<{ children: ReactNode }>) {
      return (
        <QueryClientProvider client={queryClient}>
          <Flags>
            <RealtimeProvider createSocket={createSocket}>{children}</RealtimeProvider>
          </Flags>
        </QueryClientProvider>
      );
    };
  };
  const socket = (index: number) => {
    const found = sockets[index];
    if (!found) throw new Error(`No socket ${index}`);
    return found;
  };
  const push = async (data: string) => {
    await act(async () => {
      sockets.at(-1)?.onmessage?.({ data });
      await vi.advanceTimersByTimeAsync(REALTIME_COALESCE_MS);
    });
  };
  const opened = async () => {
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    await act(async () => {
      sockets.at(-1)?.onopen?.();
      await vi.advanceTimersByTimeAsync(REALTIME_COALESCE_MS);
    });
  };

  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    sockets = [];
    queryClient = createTestQueryClient();
    auth.offline = false;
    auth.getAccessToken.mockReturnValue(jwtExpiringIn(600));
    auth.refreshAccessToken.mockResolvedValue('refreshed');
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('connects with the access token, and polls only every five minutes while connected', async () => {
    const { result, unmount } = renderHook(
      () => ({ connected: useRealtimeConnected(), poll: useRealtimePollInterval(20_000) }),
      { wrapper: wrapper() },
    );
    expect(result.current).toEqual({ connected: false, poll: 20_000 });

    await opened();

    expect(socket(0).protocols[1]).toBe(`thoughty.auth.${auth.getAccessToken()}`);
    expect(auth.refreshAccessToken).not.toHaveBeenCalled();
    expect(result.current).toEqual({ connected: true, poll: REALTIME_FALLBACK_POLL_MS });

    unmount();
    expect(socket(0).close).toHaveBeenCalledWith(1000);
  });

  it('refreshes an access token about to expire before opening, and opens nothing without one', async () => {
    auth.getAccessToken.mockReturnValue(jwtExpiringIn(5));
    renderHook(() => null, { wrapper: wrapper() });
    await opened();
    expect(auth.refreshAccessToken).toHaveBeenCalledTimes(1);
    expect(socket(0).protocols[1]).toBe('thoughty.auth.refreshed');

    auth.getAccessToken.mockReturnValue(null);
    await act(async () => {
      socket(0).onclose?.({ code: 4001 });
      await vi.advanceTimersByTimeAsync(1_000);
    });
    expect(sockets).toHaveLength(1);
  });

  it('reads again what a push names, once per burst, and tells the listeners', async () => {
    const changes = vi.fn();
    renderHook(() => useRealtimeChanges(changes), { wrapper: wrapper() });
    await opened();
    // Opening reads everything again
    expect(changes).toHaveBeenCalledTimes(1);
    queryClient.setQueryData(CONVERSATIONS_QUERY_KEY, { conversations: [{ id: 7 }] });
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries');

    await act(async () => {
      socket(0).onmessage?.({ data: '{"type":"conversation","conversationId":7}' });
      socket(0).onmessage?.({ data: '{"type":"conversation","conversationId":7}' });
      await vi.advanceTimersByTimeAsync(REALTIME_COALESCE_MS);
    });

    const keys = invalidate.mock.calls.map(([filters]) => filters?.queryKey);
    expect(keys).toEqual([UNREAD_MESSAGES_QUERY_KEY, CONVERSATIONS_QUERY_KEY, threadKey(7)]);
    expect(invalidate.mock.calls[0]?.[1]).toEqual({ cancelRefetch: false });
    expect(changes).toHaveBeenCalledTimes(2);

    // A conversation not in the list may be a new message request
    invalidate.mockClear();
    await push('{"type":"conversation","conversationId":9}');
    expect(invalidate.mock.calls.map(([filters]) => filters?.queryKey)).toContainEqual(MESSAGE_REQUESTS_QUERY_KEY);

    invalidate.mockClear();
    await act(async () => {
      socket(0).onmessage?.({ data: '{"type":"conversation","conversationId":9}' });
      socket(0).onmessage?.({ data: '{"type":"resync"}' });
      socket(0).onmessage?.({ data: '{"type":"conversation","conversationId":7}' });
      await vi.advanceTimersByTimeAsync(REALTIME_COALESCE_MS);
    });
    expect(invalidate.mock.calls.map(([filters]) => filters?.queryKey)).toEqual([['conversations']]);
  });

  it('gathers the pushes about public entries into one burst, which reads no conversation', async () => {
    const changes = vi.fn();
    renderHook(() => useRealtimeChanges(changes), { wrapper: wrapper() });
    await opened();
    expect(changes).toHaveBeenLastCalledWith(expect.objectContaining({ resync: true }));
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries');

    await act(async () => {
      socket(0).onmessage?.({ data: '{"type":"activity"}' });
      socket(0).onmessage?.({ data: '{"type":"entry","entryId":8}' });
      socket(0).onmessage?.({ data: '{"type":"entry","entryId":9}' });
      socket(0).onmessage?.({ data: '{"type":"feed"}' });
      socket(0).onmessage?.({ data: '{"type":"diary","diaryId":7}' });
      await vi.advanceTimersByTimeAsync(REALTIME_COALESCE_MS);
    });

    expect(changes).toHaveBeenCalledTimes(2);
    expect(changes).toHaveBeenLastCalledWith({
      resync: false,
      conversations: new Set(),
      activity: true,
      entries: new Set([8, 9]),
      feed: true,
      diaries: new Set([7]),
    });
    expect(invalidate).not.toHaveBeenCalled();
  });

  it('opens nothing while public sharing is off or the session is offline', async () => {
    renderHook(() => null, { wrapper: wrapper({ publicSharing: false }) });
    auth.offline = true;
    renderHook(() => null, { wrapper: wrapper() });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1_000);
    });

    expect(createSocket).not.toHaveBeenCalled();
  });

  it('keeps its children on screen', () => {
    render(<span>Journal</span>, { wrapper: wrapper() });

    expect(screen.getByText('Journal')).toBeInTheDocument();
  });
});
