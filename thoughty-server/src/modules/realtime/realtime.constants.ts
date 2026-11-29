/** Where browsers open the socket, under the API prefix so the ingress and the web image's proxy route it. */
export const REALTIME_PATH = '/api/realtime';

/** The subprotocol the server answers with. */
export const REALTIME_PROTOCOL = 'thoughty.v1';
/**
 * The access token travels as a second offered subprotocol, `thoughty.auth.<token>`: a browser cannot set
 * `Authorization` on a WebSocket, and a query string would land in access logs.
 */
export const REALTIME_AUTH_PROTOCOL_PREFIX = 'thoughty.auth.';

/** The server pings every socket this often and drops one that did not answer the previous ping. */
export const REALTIME_HEARTBEAT_MS = 30_000;
/** The client may send nothing but the text `ping` (answered `pong`); a frame larger than this closes it. */
export const REALTIME_MAX_PAYLOAD_BYTES = 64;
export const REALTIME_CLIENT_PING = 'ping';
export const REALTIME_SERVER_PONG = 'pong';
/** Client pings allowed per heartbeat; the web app sends one every 30 seconds. */
export const REALTIME_CLIENT_PINGS_PER_HEARTBEAT = 5;

/** Open sockets per writer on one replica (one per tab), and on one replica in all. */
export const REALTIME_MAX_SOCKETS_PER_USER = 5;
export const REALTIME_MAX_SOCKETS = 10_000;

/**
 * How long a revocation is remembered: an access token issued before it is refused for a new socket. Longer
 * than the access token's lifetime (15 minutes by default), after which such a token has expired anyway.
 */
export const REALTIME_REVOCATION_MEMORY_MS = 24 * 60 * 60 * 1000;

/** Closing codes the web app acts on (RFC 6455 leaves 4000 to 4999 to applications). */
export const REALTIME_CLOSE = {
  /** The server is shutting down: reconnect (to another replica). */
  goingAway: 1001,
  /** The client sent something other than a ping. */
  policyViolation: 1008,
  /** The access token expired: get a new one, then reconnect. */
  tokenExpired: 4001,
  /** The writer's sessions were revoked: refresh (which fails for a revoked session), then reconnect. */
  sessionsEnded: 4003,
  /** Public sharing, which messages belong to, is switched off. */
  featureDisabled: 4503,
} as const;

/** The identity of a socket, from its access token. */
export interface RealtimeIdentity {
  userId: number;
  /** When the access token expires, in milliseconds since the epoch: the socket closes then. */
  expiresAt: number;
}
