import { STATUS_CODES, type IncomingMessage } from 'node:http';
import type { Duplex } from 'node:stream';
import { API_ERROR_MESSAGES, type ApiErrorCode } from '@/common/errors/api-error-codes';
import { REALTIME_AUTH_PROTOCOL_PREFIX, REALTIME_PROTOCOL } from './realtime.constants';

/** Why an upgrade is refused: answered as a plain HTTP response, before any WebSocket exists. */
export class RealtimeRejection extends Error {
  constructor(
    readonly status: number,
    readonly code: ApiErrorCode,
    readonly headers: Record<string, string> = {},
  ) {
    super(API_ERROR_MESSAGES[code]);
    this.name = 'RealtimeRejection';
  }
}

/** Answers a refused upgrade with its status and the API's error body, then closes the connection. */
export function writeRejection(socket: Duplex, rejection: RealtimeRejection): void {
  if (socket.destroyed) return;
  const status = rejection.status;
  const body = JSON.stringify({
    statusCode: status,
    message: rejection.message,
    error: STATUS_CODES[status] ?? 'Error',
    code: rejection.code,
  });
  const headers = {
    Connection: 'close',
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': String(Buffer.byteLength(body)),
    ...rejection.headers,
  };
  const head = Object.entries(headers)
    .map(([name, value]) => `${name}: ${value}`)
    .join('\r\n');
  socket.end(`HTTP/1.1 ${status} ${STATUS_CODES[status] ?? ''}\r\n${head}\r\n\r\n${body}`);
}

/** The subprotocols the client offered, in order. */
function offeredProtocols(request: IncomingMessage): string[] {
  return (request.headers['sec-websocket-protocol'] ?? '')
    .split(',')
    .map((protocol) => protocol.trim())
    .filter(Boolean);
}

/** The access token offered as `thoughty.auth.<token>` beside `thoughty.v1`, or null when either is missing. */
export function readOfferedToken(request: IncomingMessage): string | null {
  const protocols = offeredProtocols(request);
  if (!protocols.includes(REALTIME_PROTOCOL)) return null;
  const offered = protocols.find((protocol) => protocol.startsWith(REALTIME_AUTH_PROTOCOL_PREFIX));
  return offered ? offered.slice(REALTIME_AUTH_PROTOCOL_PREFIX.length) || null : null;
}

/** The request's path without its query string. */
export function requestPath(request: IncomingMessage): string {
  const url = request.url ?? '';
  const query = url.indexOf('?');
  return query === -1 ? url : url.slice(0, query);
}
