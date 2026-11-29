import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EventEmitter } from 'node:events';
import type { ClientConfig } from 'pg';
import {
  LISTEN_CHECK_MS,
  LISTEN_RETRY_MAX_MS,
  LISTEN_RETRY_MIN_MS,
  RealtimeNotifyBridge,
  type ListenClient,
} from './realtime-notify-bridge';

class FakeClient extends EventEmitter {
  readonly queries: string[] = [];
  connect = jest.fn().mockResolvedValue(undefined);
  end = jest.fn().mockResolvedValue(undefined);
  failQueries = false;

  constructor(readonly config: ClientConfig) {
    super();
  }

  query = jest.fn(async (sql: string) => {
    this.queries.push(sql);
    if (this.failQueries) throw new Error('connection lost');
    return [];
  });

  notify(payload: string, channel = 'thoughty_realtime') {
    this.emit('notification', { channel, payload, processId: 1 });
  }
}

/** Lets the bridge's pending promises (connect, LISTEN) settle under fake timers. */
const settle = async () => {
  for (let index = 0; index < 5; index += 1) await Promise.resolve();
};

describe('RealtimeNotifyBridge', () => {
  const clients: FakeClient[] = [];
  const listener = { onEvent: jest.fn(), onResync: jest.fn() };
  const config = new ConfigService({
    POSTGRES_HOST: 'db.internal',
    POSTGRES_PORT: '6543',
    POSTGRES_USER: 'thoughty',
    POSTGRES_PASSWORD: 'secret',
    POSTGRES_DB: 'journal',
    POSTGRES_READ_REPLICA_HOSTS: 'replica.internal',
  });
  let bridge: RealtimeNotifyBridge;
  let warn: jest.SpyInstance;

  beforeEach(() => {
    jest.useFakeTimers();
    clients.length = 0;
    jest.clearAllMocks();
    warn = jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
    bridge = new RealtimeNotifyBridge(config, (clientConfig) => {
      const client = new FakeClient(clientConfig);
      clients.push(client);
      return client as unknown as ListenClient;
    });
  });

  afterEach(async () => {
    await bridge.stop();
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('listens on the primary, outside the pool, and passes on well-formed events', async () => {
    bridge.start(listener);
    bridge.start(listener);
    await settle();

    expect(clients).toHaveLength(1);
    expect(clients[0].config).toEqual(
      expect.objectContaining({
        host: 'db.internal',
        port: 6543,
        user: 'thoughty',
        password: 'secret',
        database: 'journal',
        keepAlive: true,
      }),
    );
    expect(clients[0].queries).toEqual(['LISTEN thoughty_realtime']);
    expect(bridge.listening).toBe(true);

    clients[0].notify('{"type":"conversation","conversationId":7,"userIds":[2]}');
    clients[0].notify('{"type":"conversation","conversationId":8,"userIds":[2]}', 'other_channel');
    clients[0].notify('garbage');

    expect(listener.onEvent).toHaveBeenCalledTimes(1);
    expect(listener.onEvent).toHaveBeenCalledWith({
      type: 'conversation',
      conversationId: 7,
      userIds: [2],
    });
    expect(listener.onResync).not.toHaveBeenCalled();
  });

  it('connects again with a growing wait when the connection is lost, and asks for a resync', async () => {
    bridge.start(listener);
    await settle();

    clients[0].emit('error', new Error('terminated by administrator'));
    clients[0].emit('end');
    expect(bridge.listening).toBe(false);
    // A retired connection's late errors are ignored, not thrown
    expect(() => clients[0].emit('error', new Error('late'))).not.toThrow();
    expect(warn).toHaveBeenCalledWith(
      'Real-time notifications connection lost',
      expect.objectContaining({
        errorMessage: 'terminated by administrator',
        retryInMs: LISTEN_RETRY_MIN_MS,
      }),
    );

    await jest.advanceTimersByTimeAsync(LISTEN_RETRY_MIN_MS);
    expect(clients).toHaveLength(2);
    expect(bridge.listening).toBe(true);
    expect(listener.onResync).toHaveBeenCalledTimes(1);
  });

  it('keeps trying while the database cannot be reached, waiting at most the longest', async () => {
    bridge = new RealtimeNotifyBridge(config, (clientConfig) => {
      const client = new FakeClient(clientConfig);
      client.connect.mockRejectedValue(new Error('ECONNREFUSED'));
      clients.push(client);
      return client as unknown as ListenClient;
    });
    bridge.start(listener);
    await settle();
    for (let attempt = 0; attempt < 8; attempt += 1) {
      await jest.advanceTimersByTimeAsync(LISTEN_RETRY_MAX_MS);
    }

    expect(clients.length).toBeGreaterThan(5);
    const waits = warn.mock.calls.map(
      ([, details]) => (details as { retryInMs: number }).retryInMs,
    );
    expect(waits.slice(0, 3)).toEqual([1_000, 2_000, 4_000]);
    expect(Math.max(...waits)).toBe(LISTEN_RETRY_MAX_MS);
    expect(listener.onResync).not.toHaveBeenCalled();
  });

  it('notices a connection that died without a word when its check fails', async () => {
    bridge.start(listener);
    await settle();
    clients[0].failQueries = true;

    await jest.advanceTimersByTimeAsync(LISTEN_CHECK_MS);

    expect(clients[0].queries).toContain('SELECT 1');
    expect(bridge.listening).toBe(false);
    await jest.advanceTimersByTimeAsync(LISTEN_RETRY_MIN_MS);
    expect(bridge.listening).toBe(true);
  });

  it('stops for good: no retry, and a connection still opening is closed', async () => {
    bridge.start(listener);
    await bridge.stop();
    await settle();

    expect(clients[0].end).toHaveBeenCalled();
    expect(bridge.listening).toBe(false);
    await jest.advanceTimersByTimeAsync(LISTEN_RETRY_MAX_MS * 2);
    expect(clients).toHaveLength(1);
  });

  it('ends its connection when stopped', async () => {
    bridge.start(listener);
    await settle();

    await bridge.stop();

    expect(clients[0].end).toHaveBeenCalled();
    clients[0].notify('{"type":"sessions","userId":2,"at":1}');
    expect(listener.onEvent).not.toHaveBeenCalled();
  });
});
