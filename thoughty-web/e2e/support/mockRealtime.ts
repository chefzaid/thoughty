import type { Page, WebSocketRoute } from '@playwright/test';

/** What the API's real-time socket pushes (docs/architecture.md › Real-time updates). */
export type MockRealtimeEvent =
  | { type: 'conversation'; conversationId: number }
  | { type: 'activity' }
  | { type: 'entry'; entryId: number }
  | { type: 'feed' }
  | { type: 'diary'; diaryId: number }
  | { type: 'resync' };

/**
 * The API's real-time socket in the mock app: every `/api/realtime` socket the page opens is answered here and
 * never reaches a server. It answers the app's pings, as the API does, and a spec pushes events with `push`, or
 * closes the sockets with the API's codes with `close`.
 */
export class MockRealtime {
  readonly sockets: WebSocketRoute[] = [];
  private readonly open = new Set<WebSocketRoute>();

  attach(socket: WebSocketRoute): void {
    this.sockets.push(socket);
    this.open.add(socket);
    socket.onMessage((message) => {
      if (message === 'ping') socket.send('pong');
    });
    socket.onClose(() => this.open.delete(socket));
  }

  /** How many sockets are open now. */
  get openCount(): number {
    return this.open.size;
  }

  push(event: MockRealtimeEvent): void {
    for (const socket of this.open) socket.send(JSON.stringify(event));
  }

  /** Closes every open socket as the API does, e.g. 4001 when the access token expired. */
  async close(code: number, reason = ''): Promise<void> {
    await Promise.all([...this.open].map((socket) => socket.close({ code, reason })));
  }
}

export async function routeMockRealtime(page: Page): Promise<MockRealtime> {
  const realtime = new MockRealtime();
  await page.routeWebSocket(/\/api\/realtime$/, (socket) => realtime.attach(socket));
  return realtime;
}
