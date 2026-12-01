/**
 * The browser's end of the API's real-time socket (`/api/realtime`, docs/architecture.md › Real-time updates).
 * The server only says that something changed (a conversation, the writer's notifications, the comments or likes
 * of a public entry they wrote or commented on, the entries of the writers they follow, a diary shared with them), or to read everything
 * again; the app then reads it through the REST routes. The socket reconnects with a growing, jittered wait, and sends nothing but
 * `ping`, to notice a connection that died without a word.
 */

export type RealtimeEvent =
  | { type: 'conversation'; conversationId: number }
  /** Someone liked, commented on or followed: the bell's count. */
  | { type: 'activity' }
  /** The comments or likes of this public entry. */
  | { type: 'entry'; entryId: number }
  /** A writer the reader follows published a public entry. */
  | { type: 'feed' }
  /** An entry or a member of this diary shared with the reader changed (ADR 0026). */
  | { type: 'diary'; diaryId: number }
  /** Read everything again: the socket (re)opened, or the server missed events. */
  | { type: 'resync' };

export const REALTIME_PATH = '/api/realtime';
export const REALTIME_PROTOCOL = 'thoughty.v1';
/** A browser cannot set `Authorization` on a WebSocket: the access token goes as a second subprotocol. */
export const REALTIME_AUTH_PROTOCOL_PREFIX = 'thoughty.auth.';

/** Closing codes the server sends, besides the standard ones. */
export const REALTIME_CLOSE = {
  tokenExpired: 4001,
  sessionsEnded: 4003,
  featureDisabled: 4503,
} as const;

export const PING_INTERVAL_MS = 30_000;
export const PONG_TIMEOUT_MS = 10_000;
export const RECONNECT_MIN_MS = 1_000;
export const RECONNECT_MAX_MS = 60_000;
/** After an expired token or ended sessions, the next try comes within this, once a new token is in hand. */
export const RECONNECT_AFTER_REFRESH_MS = 1_000;
/** A connection open at least this long starts the waits again from the shortest. */
export const STABLE_CONNECTION_MS = 10_000;

export interface RealtimeClientOptions {
  url: string;
  /** The access token to open with; `refresh` asks for a new one (the server said the last one expired or ended). */
  getToken: (refresh: boolean) => Promise<string | null>;
  onEvent: (event: RealtimeEvent) => void;
  onConnectedChange: (connected: boolean) => void;
  createSocket?: (url: string, protocols: string[]) => WebSocket;
  random?: () => number;
  /** Where `online` is listened to, to try again at once when the connection comes back. */
  target?: Pick<Window, 'addEventListener' | 'removeEventListener'>;
}

export interface RealtimeClient {
  start: () => void;
  stop: () => void;
}

/** The socket's address on the page's own origin: `wss:` on an `https:` page. */
export function realtimeUrl(location: Pick<Location, 'protocol' | 'host'>): string {
  return `${location.protocol === 'https:' ? 'wss:' : 'ws:'}//${location.host}${REALTIME_PATH}`;
}

/** What the server sent, or null for anything else (never trusted further). */
export function parseRealtimeEvent(data: unknown): RealtimeEvent | null {
  if (typeof data !== 'string') return null;
  let value: unknown;
  try {
    value = JSON.parse(data);
  } catch {
    return null;
  }
  const event = value as Partial<{ type: unknown; conversationId: unknown; entryId: unknown; diaryId: unknown }> | null;
  switch (event?.type) {
    case 'resync':
    case 'activity':
    case 'feed':
      return { type: event.type };
    case 'conversation':
      return Number.isInteger(event.conversationId) ? { type: 'conversation', conversationId: event.conversationId as number } : null;
    case 'entry':
      return Number.isInteger(event.entryId) ? { type: 'entry', entryId: event.entryId as number } : null;
    case 'diary':
      return Number.isInteger(event.diaryId) ? { type: 'diary', diaryId: event.diaryId as number } : null;
    default:
      return null;
  }
}

export function createRealtimeClient({
  url,
  getToken,
  onEvent,
  onConnectedChange,
  createSocket = (address, protocols) => new WebSocket(address, protocols),
  random = Math.random,
  target = globalThis.window,
}: RealtimeClientOptions): RealtimeClient {
  let running = false;
  let socket: WebSocket | null = null;
  let connected = false;
  let failures = 0;
  let refreshNext = false;
  let openedAt = 0;
  /** Grows with every try and every stop, so a token that arrives after either opens nothing. */
  let attempt = 0;
  let retryTimer: ReturnType<typeof setTimeout> | undefined;
  let pingTimer: ReturnType<typeof setInterval> | undefined;
  let pongTimer: ReturnType<typeof setTimeout> | undefined;

  const setConnected = (value: boolean) => {
    if (connected === value) return;
    connected = value;
    onConnectedChange(value);
  };

  const stopPinging = () => {
    clearInterval(pingTimer);
    clearTimeout(pongTimer);
    pingTimer = undefined;
    pongTimer = undefined;
  };

  const detach = (ws: WebSocket) => {
    ws.onopen = null;
    ws.onmessage = null;
    ws.onclose = null;
    ws.onerror = null;
  };

  const scheduleRetry = (delay: number) => {
    clearTimeout(retryTimer);
    retryTimer = setTimeout(() => void connect(), delay);
  };

  /** Full jitter over the upper half, so many tabs cut off at once do not come back at once. */
  const backoff = () => {
    const ceiling = Math.min(RECONNECT_MAX_MS, RECONNECT_MIN_MS * 2 ** failures);
    failures += 1;
    return Math.round(ceiling / 2 + random() * (ceiling / 2));
  };

  const closed = (ws: WebSocket, code: number) => {
    if (socket !== ws) return;
    detach(ws);
    socket = null;
    stopPinging();
    setConnected(false);
    if (!running) return;
    if (openedAt > 0 && Date.now() - openedAt >= STABLE_CONNECTION_MS) failures = 0;
    openedAt = 0;
    if (code === REALTIME_CLOSE.tokenExpired || code === REALTIME_CLOSE.sessionsEnded) {
      // A new token first: a revoked session's refresh fails, which signs it out
      refreshNext = true;
      scheduleRetry(Math.round(random() * RECONNECT_AFTER_REFRESH_MS));
      return;
    }
    scheduleRetry(code === REALTIME_CLOSE.featureDisabled ? RECONNECT_MAX_MS : backoff());
  };

  const startPinging = (ws: WebSocket) => {
    pingTimer = setInterval(() => {
      ws.send('ping');
      // No answer in time: the connection is gone even if the browser has not noticed
      pongTimer ??= setTimeout(() => {
        try {
          ws.close();
        } finally {
          closed(ws, 0);
        }
      }, PONG_TIMEOUT_MS);
    }, PING_INTERVAL_MS);
  };

  const receive = (data: unknown) => {
    if (data === 'pong') {
      clearTimeout(pongTimer);
      pongTimer = undefined;
      return;
    }
    const event = parseRealtimeEvent(data);
    if (event) onEvent(event);
  };

  async function connect(): Promise<void> {
    retryTimer = undefined;
    const current = ++attempt;
    const refresh = refreshNext;
    refreshNext = false;
    let token: string | null = null;
    try {
      token = await getToken(refresh);
    } catch {
      token = null;
    }
    if (!running || current !== attempt) return;
    if (!token) {
      scheduleRetry(backoff());
      return;
    }
    let ws: WebSocket;
    try {
      ws = createSocket(url, [REALTIME_PROTOCOL, `${REALTIME_AUTH_PROTOCOL_PREFIX}${token}`]);
    } catch {
      scheduleRetry(backoff());
      return;
    }
    socket = ws;
    ws.onopen = () => {
      openedAt = Date.now();
      setConnected(true);
      startPinging(ws);
      // Whatever happened while it was closed
      onEvent({ type: 'resync' });
    };
    ws.onmessage = (message: MessageEvent) => receive(message.data);
    ws.onclose = (event: CloseEvent) => closed(ws, event.code);
    // A close always follows an error
    ws.onerror = () => undefined;
  }

  /** The connection came back: try at once, from the shortest wait. */
  const onOnline = () => {
    if (!running || socket || retryTimer === undefined) return;
    failures = 0;
    clearTimeout(retryTimer);
    void connect();
  };

  return {
    start: () => {
      if (running) return;
      running = true;
      failures = 0;
      target?.addEventListener('online', onOnline);
      void connect();
    },
    stop: () => {
      if (!running) return;
      running = false;
      attempt += 1;
      target?.removeEventListener('online', onOnline);
      clearTimeout(retryTimer);
      retryTimer = undefined;
      stopPinging();
      const ws = socket;
      socket = null;
      if (ws) {
        detach(ws);
        ws.close(1000);
      }
      setConnected(false);
    },
  };
}

/** An access token this close to expiring is refreshed before a socket opens with it. */
export const TOKEN_EXPIRY_MARGIN_MS = 30_000;

/**
 * Whether an access token (a JWT) expires within the margin, by its `exp`. A token whose payload cannot be read
 * is sent as it is: the server decides, and the page never refreshes in a loop over it.
 */
export function tokenExpiresSoon(token: string, now = Date.now()): boolean {
  try {
    const payload = token.split('.')[1]?.replaceAll('-', '+').replaceAll('_', '/') ?? '';
    const { exp } = JSON.parse(atob(payload)) as { exp?: unknown };
    return typeof exp === 'number' && exp * 1000 - now < TOKEN_EXPIRY_MARGIN_MS;
  } catch {
    return false;
  }
}
