import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { WebSocket, type ClientOptions } from 'ws';
import {
  REALTIME_AUTH_PROTOCOL_PREFIX,
  REALTIME_PATH,
  REALTIME_PROTOCOL,
} from './realtime.constants';

/** An origin the API accepts by default (`CORS_ORIGIN` unset). */
export const ALLOWED_ORIGIN = 'http://localhost:5173';

/** A socket that opened, with what it received and how it closed. */
export interface OpenedSocket {
  socket: WebSocket;
  protocol: string;
  messages: string[];
  closed: Promise<{ code: number; reason: string }>;
  /** Resolves with the next message (or one already received and not taken yet). */
  next: () => Promise<string>;
}

export type ConnectResult =
  { opened: OpenedSocket } | { status: number; body: string; headers: Record<string, unknown> };

export interface ConnectOptions extends ClientOptions {
  token?: string | null;
  path?: string;
  protocols?: string[];
}

/** Opens a socket to `/api/realtime` the way the web app does, or answers the HTTP refusal. */
export function connect(
  baseUrl: string,
  { token, path = REALTIME_PATH, protocols, ...options }: ConnectOptions = {},
): Promise<ConnectResult> {
  const offered = protocols ?? [
    REALTIME_PROTOCOL,
    ...(token ? [`${REALTIME_AUTH_PROTOCOL_PREFIX}${token}`] : []),
  ];
  const socket = new WebSocket(`${baseUrl.replace(/^http/, 'ws')}${path}`, offered, {
    origin: ALLOWED_ORIGIN,
    ...options,
  });
  return new Promise((resolve, reject) => {
    socket.once('unexpected-response', (_request, response) => {
      let body = '';
      response.on('data', (chunk: Buffer) => (body += chunk.toString()));
      response.on('end', () =>
        resolve({ status: response.statusCode ?? 0, body, headers: response.headers }),
      );
      response.on('error', () =>
        resolve({ status: response.statusCode ?? 0, body, headers: response.headers }),
      );
    });
    socket.once('error', reject);
    socket.once('open', () => {
      socket.off('error', reject);
      socket.on('error', () => undefined);
      resolve({ opened: track(socket) });
    });
  });
}

function track(socket: WebSocket): OpenedSocket {
  const messages: string[] = [];
  let taken = 0;
  const waiting: ((message: string) => void)[] = [];
  socket.on('message', (data) => {
    messages.push(data.toString());
    const waiter = waiting.shift();
    if (waiter) waiter(messages[taken++]);
  });
  const closed = new Promise<{ code: number; reason: string }>((resolve) =>
    socket.once('close', (code, reason) => resolve({ code, reason: reason.toString() })),
  );
  return {
    socket,
    protocol: socket.protocol,
    messages,
    closed,
    next: () =>
      taken < messages.length
        ? Promise.resolve(messages[taken++])
        : new Promise((resolve) => waiting.push(resolve)),
  };
}

/** The socket that opened; fails the test with the refusal otherwise. */
export async function open(baseUrl: string, options: ConnectOptions): Promise<OpenedSocket> {
  const result = await connect(baseUrl, options);
  if ('opened' in result) return result.opened;
  throw new Error(`Socket refused: ${result.status} ${result.body}`);
}

/** The HTTP status of a refused upgrade; fails the test when it opened. */
export async function refusal(
  baseUrl: string,
  options: ConnectOptions,
): Promise<{ status: number; code: string; headers: Record<string, unknown> }> {
  const result = await connect(baseUrl, options);
  if ('opened' in result) {
    result.opened.socket.terminate();
    throw new Error('The socket opened');
  }
  return {
    status: result.status,
    code: (JSON.parse(result.body) as { code: string }).code,
    headers: result.headers,
  };
}

/** A plain HTTP server on a free local port, for the gateway to attach to. */
export async function startHttpServer(): Promise<{
  server: Server;
  baseUrl: string;
  close: () => Promise<void>;
}> {
  const server = createServer((_request, response) => response.writeHead(404).end());
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;
  return {
    server,
    baseUrl: `http://127.0.0.1:${port}`,
    close: () =>
      new Promise<void>((resolve) => {
        server.closeAllConnections();
        server.close(() => resolve());
      }),
  };
}

/** Waits until `check` holds, polling, or fails after `timeoutMs`. */
export async function waitFor(check: () => boolean, timeoutMs = 5_000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (!check()) {
    if (Date.now() > deadline) throw new Error('Timed out waiting');
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
}
