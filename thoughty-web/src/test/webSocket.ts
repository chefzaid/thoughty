import { vi } from 'vitest';

/**
 * A WebSocket that never connects, put in place of the browser's for every unit test: the signed-in app opens
 * the real-time socket, and no test should reach a server. A test that needs one that opens gives the realtime
 * client its own (`createSocket`).
 */
export class InertWebSocket {
  static readonly CONNECTING = 0;
  static readonly OPEN = 1;
  static readonly CLOSING = 2;
  static readonly CLOSED = 3;
  readonly readyState = InertWebSocket.CONNECTING;
  onopen: ((event: Event) => void) | null = null;
  onmessage: ((event: MessageEvent) => void) | null = null;
  onclose: ((event: CloseEvent) => void) | null = null;
  onerror: ((event: Event) => void) | null = null;
  readonly send = vi.fn();
  readonly close = vi.fn();

  constructor(
    readonly url: string,
    readonly protocols?: string | string[],
  ) {}
}

export function installInertWebSocket(): void {
  globalThis.WebSocket = InertWebSocket as unknown as typeof WebSocket;
}
