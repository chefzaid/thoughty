import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest';

import {
  createRealtimeClient,
  parseRealtimeEvent,
  PING_INTERVAL_MS,
  PONG_TIMEOUT_MS,
  realtimeUrl,
  RECONNECT_MAX_MS,
  STABLE_CONNECTION_MS,
  tokenExpiresSoon,
  type RealtimeClientOptions,
  type RealtimeEvent,
} from './realtimeClient';

/** A socket the test opens, answers and closes. */
class FakeSocket {
  onopen: (() => void) | null = null;
  onmessage: ((event: { data: unknown }) => void) | null = null;
  onclose: ((event: { code: number }) => void) | null = null;
  onerror: (() => void) | null = null;
  readonly sent: string[] = [];
  readonly close = vi.fn();

  constructor(
    readonly url: string,
    readonly protocols: string[],
  ) {}

  send(data: string) {
    this.sent.push(data);
  }

  open() {
    this.onopen?.();
  }

  receive(data: unknown) {
    this.onmessage?.({ data });
  }

  closeWith(code: number) {
    this.onclose?.({ code });
  }
}

const jwt = (claims: Record<string, unknown>) =>
  `header.${btoa(JSON.stringify(claims)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')}.signature`;

describe('realtime client', () => {
  let sockets: FakeSocket[];
  let options: RealtimeClientOptions & {
    getToken: Mock<(refresh: boolean) => Promise<string | null>>;
    onEvent: Mock<(event: RealtimeEvent) => void>;
    onConnectedChange: Mock<(connected: boolean) => void>;
  };
  const target = new EventTarget();
  const last = () => sockets.at(-1) as FakeSocket;
  const first = () => sockets[0] as FakeSocket;
  /** Lets the token's promise settle, then runs the timers due within `ms`. */
  const advance = async (ms = 0) => {
    await vi.advanceTimersByTimeAsync(ms);
  };

  beforeEach(() => {
    vi.useFakeTimers();
    sockets = [];
    options = {
      url: 'wss://thoughty.example.com/api/realtime',
      getToken: vi.fn<(refresh: boolean) => Promise<string | null>>().mockResolvedValue('token-1'),
      onEvent: vi.fn<(event: RealtimeEvent) => void>(),
      onConnectedChange: vi.fn<(connected: boolean) => void>(),
      createSocket: (url, protocols) => {
        const socket = new FakeSocket(url, protocols);
        sockets.push(socket);
        return socket as unknown as WebSocket;
      },
      random: () => 0.5,
      target: target as unknown as Window,
    };
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('opens with the access token as a subprotocol and reads everything again once open', async () => {
    const client = createRealtimeClient(options);
    client.start();
    client.start();
    await advance();

    expect(sockets).toHaveLength(1);
    expect(last().url).toBe('wss://thoughty.example.com/api/realtime');
    expect(last().protocols).toEqual(['thoughty.v1', 'thoughty.auth.token-1']);
    expect(options.getToken).toHaveBeenCalledWith(false);

    last().open();
    expect(options.onConnectedChange).toHaveBeenCalledWith(true);
    expect(options.onEvent).toHaveBeenCalledWith({ type: 'resync' });

    last().receive('{"type":"conversation","conversationId":7}');
    last().receive('{"type":"other"}');
    last().receive(new ArrayBuffer(2));
    expect(options.onEvent).toHaveBeenLastCalledWith({ type: 'conversation', conversationId: 7 });
    expect(options.onEvent).toHaveBeenCalledTimes(2);

    client.stop();
    expect(last().close).toHaveBeenCalledWith(1000);
    expect(options.onConnectedChange).toHaveBeenLastCalledWith(false);
  });

  it('pings, and drops a connection that stopped answering', async () => {
    const client = createRealtimeClient(options);
    client.start();
    await advance();
    last().open();

    await advance(PING_INTERVAL_MS);
    expect(last().sent).toEqual(['ping']);
    last().receive('pong');
    await advance(PING_INTERVAL_MS);
    expect(last().sent).toEqual(['ping', 'ping']);

    await advance(PONG_TIMEOUT_MS);
    expect(first().close).toHaveBeenCalled();
    expect(options.onConnectedChange).toHaveBeenLastCalledWith(false);
    // A later close event of the dropped socket changes nothing
    first().closeWith(1006);

    await advance(1_000);
    expect(sockets).toHaveLength(2);
    client.stop();
  });

  it('waits longer after each failure, with jitter, and starts again after a stable connection', async () => {
    const client = createRealtimeClient({ ...options, random: () => 0 });
    client.start();
    await advance();
    last().closeWith(1006);
    await advance(499);
    expect(sockets).toHaveLength(1);
    await advance(1);
    expect(sockets).toHaveLength(2);
    last().closeWith(1006);
    await advance(999);
    expect(sockets).toHaveLength(2);
    await advance(1);
    expect(sockets).toHaveLength(3);

    for (let failure = 0; failure < 10; failure += 1) {
      last().closeWith(1006);
      await advance(RECONNECT_MAX_MS);
    }
    const count = sockets.length;
    last().closeWith(1006);
    await advance(RECONNECT_MAX_MS / 2);
    expect(sockets).toHaveLength(count + 1);

    // Open long enough: the next wait is the shortest again
    last().open();
    await advance(STABLE_CONNECTION_MS);
    last().closeWith(1001);
    await advance(500);
    expect(sockets).toHaveLength(count + 2);
    client.stop();
  });

  it('gets a new token before coming back after an expired token or ended sessions', async () => {
    const client = createRealtimeClient(options);
    client.start();
    await advance();
    last().open();

    options.getToken.mockResolvedValue('token-2');
    last().closeWith(4001);
    await advance(1_000);
    expect(options.getToken).toHaveBeenLastCalledWith(true);
    expect(last().protocols).toContain('thoughty.auth.token-2');

    last().open();
    last().closeWith(4003);
    await advance(1_000);
    expect(options.getToken).toHaveBeenLastCalledWith(true);
    expect(sockets).toHaveLength(3);

    // Then an ordinary failure asks for no new token
    last().closeWith(1006);
    await advance(1_000);
    expect(options.getToken).toHaveBeenLastCalledWith(false);
    client.stop();
  });

  it('waits the longest while public sharing is off, and tries again without a token', async () => {
    const client = createRealtimeClient(options);
    client.start();
    await advance();
    last().closeWith(4503);
    await advance(RECONNECT_MAX_MS - 1);
    expect(sockets).toHaveLength(1);
    await advance(1);
    expect(sockets).toHaveLength(2);

    options.getToken.mockResolvedValueOnce(null).mockRejectedValueOnce(new Error('offline'));
    last().closeWith(1006);
    await advance(RECONNECT_MAX_MS * 3);
    expect(options.getToken.mock.calls.length).toBeGreaterThanOrEqual(4);
    client.stop();
  });

  it('tries again at once when the browser is back online, and not after stopping', async () => {
    const client = createRealtimeClient(options);
    client.start();
    await advance();
    last().closeWith(1006);
    await advance(10);

    target.dispatchEvent(new Event('online'));
    await advance();
    expect(sockets).toHaveLength(2);
    // Already connecting: nothing more
    target.dispatchEvent(new Event('online'));
    await advance();
    expect(sockets).toHaveLength(2);

    client.stop();
    client.stop();
    target.dispatchEvent(new Event('online'));
    await advance(RECONNECT_MAX_MS);
    expect(sockets).toHaveLength(2);
  });

  it('opens nothing when stopped while the token was on its way, or when the socket cannot be made', async () => {
    let resolveToken: (token: string) => void = () => undefined;
    options.getToken.mockReturnValueOnce(new Promise((resolve) => (resolveToken = resolve)));
    const client = createRealtimeClient(options);
    client.start();
    client.stop();
    resolveToken('late');
    await advance();
    expect(sockets).toHaveLength(0);

    const failing = createRealtimeClient({
      ...options,
      createSocket: () => {
        throw new SyntaxError('blocked');
      },
    });
    failing.start();
    await advance(RECONNECT_MAX_MS);
    expect(options.getToken.mock.calls.length).toBeGreaterThan(1);
    failing.stop();
  });

  it('builds the address on the page’s origin', () => {
    expect(realtimeUrl({ protocol: 'https:', host: 'thoughty.example.com' })).toBe(
      'wss://thoughty.example.com/api/realtime',
    );
    expect(realtimeUrl({ protocol: 'http:', host: 'localhost:5173' })).toBe('ws://localhost:5173/api/realtime');
  });

  it('reads only the events the server sends', () => {
    expect(parseRealtimeEvent('{"type":"resync"}')).toEqual({ type: 'resync' });
    expect(parseRealtimeEvent('{"type":"conversation","conversationId":"7"}')).toBeNull();
    expect(parseRealtimeEvent('{"type":"activity","userId":2}')).toEqual({ type: 'activity' });
    expect(parseRealtimeEvent('{"type":"feed","authorId":2}')).toEqual({ type: 'feed' });
    expect(parseRealtimeEvent('{"type":"entry","entryId":8}')).toEqual({ type: 'entry', entryId: 8 });
    expect(parseRealtimeEvent('{"type":"entry"}')).toBeNull();
    expect(parseRealtimeEvent('{"type":"diary","diaryId":7}')).toEqual({ type: 'diary', diaryId: 7 });
    expect(parseRealtimeEvent('{"type":"diary","diaryId":"7"}')).toBeNull();
    expect(parseRealtimeEvent('{"type":"other"}')).toBeNull();
    expect(parseRealtimeEvent('not json')).toBeNull();
    expect(parseRealtimeEvent('null')).toBeNull();
    expect(parseRealtimeEvent(7)).toBeNull();
  });

  it('tells an access token about to expire by its exp', () => {
    const now = Date.parse('2026-11-29T10:00:00Z');
    expect(tokenExpiresSoon(jwt({ exp: now / 1000 + 10 }), now)).toBe(true);
    expect(tokenExpiresSoon(jwt({ exp: now / 1000 + 600 }), now)).toBe(false);
    expect(tokenExpiresSoon(jwt({ userId: 4 }), now)).toBe(false);
    expect(tokenExpiresSoon('mock-token', now)).toBe(false);
    expect(tokenExpiresSoon('a.%%%.b', now)).toBe(false);
  });
});
