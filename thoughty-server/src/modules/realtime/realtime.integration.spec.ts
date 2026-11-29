import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { HttpAdapterHost } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { ThrottlerStorageService } from '@nestjs/throttler';
import type { DataSource } from 'typeorm';
import { notifyConversationMembers, notifySessionsEnded } from '@/common/realtime/realtime-events';
import {
  createPostgresTestDatabase,
  describePostgres,
  POSTGRES_SETUP_TIMEOUT_MS,
  type PostgresTestDatabase,
} from '@/database/postgres-test-database.test-helpers';
import { ConversationsService } from '../messages/conversations.service';
import { RealtimeAuthService } from './realtime-auth.service';
import { RealtimeNotifyBridge } from './realtime-notify-bridge';
import { RealtimeGateway } from './realtime.gateway';
import { REALTIME_CLOSE } from './realtime.constants';
import { open, startHttpServer, waitFor, type OpenedSocket } from './realtime.test-helpers';

/**
 * A message written on PostgreSQL reaches a writer's socket through `NOTIFY`, the bridge's own `LISTEN`
 * connection and the gateway, as it does across replicas: the writing replica and the listening one only share
 * the database.
 */
describePostgres('Real-time notifications on PostgreSQL', () => {
  const jwt = new JwtService({ secret: 'realtime-integration', signOptions: { expiresIn: '15m' } });
  const flags = { isEnabled: jest.fn().mockResolvedValue(true) };
  let database: PostgresTestDatabase;
  let dataSource: DataSource;
  let bridge: RealtimeNotifyBridge;
  let gateway: RealtimeGateway;
  let storage: ThrottlerStorageService;
  let http: Awaited<ReturnType<typeof startHttpServer>>;
  let conversations: ConversationsService;
  const ids = { alice: 0, bob: 0, carol: 0 };

  const query = (sql: string, parameters: unknown[] = []) => dataSource.query(sql, parameters);
  const socketOf = (userId: number) => open(http.baseUrl, { token: jwt.sign({ userId }) });
  /** The listening connection's own backend, as `pg_stat_activity` shows it. */
  const listenerBackend = async () =>
    (await query(
      `SELECT pid FROM pg_stat_activity WHERE application_name = 'thoughty-realtime' AND datname = current_database()`,
    )) as { pid: number }[];

  beforeAll(async () => {
    database = await createPostgresTestDatabase();
    dataSource = database.dataSource;
    for (const name of Object.keys(ids) as (keyof typeof ids)[]) {
      [{ id: ids[name] }] = await query(
        `INSERT INTO users (username, email, auth_provider) VALUES ($1, $2, 'local') RETURNING id`,
        [name, `${name}@example.com`],
      );
    }
    await query(
      `INSERT INTO user_follows (follower_id, followed_id, status) VALUES ($1, $2, 'approved'), ($2, $1, 'approved')`,
      [ids.alice, ids.bob],
    );
    conversations = new ConversationsService(dataSource);

    const { hostname, port, username, password, pathname } = new URL(database.url);
    const config = new ConfigService({
      POSTGRES_HOST: hostname,
      POSTGRES_PORT: port || '5432',
      POSTGRES_USER: decodeURIComponent(username),
      POSTGRES_PASSWORD: decodeURIComponent(password),
      POSTGRES_DB: pathname.slice(1),
    });
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
    http = await startHttpServer();
    bridge = new RealtimeNotifyBridge(config);
    storage = new ThrottlerStorageService();
    gateway = new RealtimeGateway(
      { httpAdapter: { getHttpServer: () => http.server } } as unknown as HttpAdapterHost,
      new RealtimeAuthService(jwt, dataSource),
      bridge,
      flags as never,
      storage,
    );
    gateway.onApplicationBootstrap();
    await waitFor(() => bridge.listening);
  }, POSTGRES_SETUP_TIMEOUT_MS);

  afterAll(async () => {
    await gateway?.beforeApplicationShutdown();
    storage?.onApplicationShutdown();
    await http?.close();
    await database?.drop();
    jest.restoreAllMocks();
  });

  it("pushes a new message to every member's sockets, once it commits", async () => {
    const bob = await socketOf(ids.bob);
    const aliceElsewhere = await socketOf(ids.alice);
    const carol = await socketOf(ids.carol);
    const conversation = await conversations.open(ids.alice, ids.bob);

    await conversations.send(ids.alice, conversation.id, 'Coffee on Sunday?');

    const pushed = { type: 'conversation', conversationId: conversation.id };
    expect(JSON.parse(await bob.next())).toEqual(pushed);
    // The sender's other tabs too
    expect(JSON.parse(await aliceElsewhere.next())).toEqual(pushed);
    // The browser then reads it through the REST routes, with every visibility rule
    expect((await conversations.thread(ids.bob, conversation.id)).messages.at(-1)?.body).toBe(
      'Coffee on Sunday?',
    );

    // Another writer hears nothing
    expect(carol.messages).toEqual([]);
    for (const socket of [bob, aliceElsewhere, carol]) socket.socket.close();
  });

  it('sends nothing for a transaction that rolls back', async () => {
    const bob = await socketOf(ids.bob);
    const conversation = await conversations.open(ids.alice, ids.bob);

    await expect(
      dataSource.transaction(async (manager) => {
        await notifyConversationMembers(manager, conversation.id);
        throw new Error('rolled back');
      }),
    ).rejects.toThrow('rolled back');
    await notifyConversationMembers(dataSource, conversation.id, [ids.carol]);

    // The first push bob gets is the committed one
    expect(JSON.parse(await bob.next())).toEqual({
      type: 'conversation',
      conversationId: conversation.id,
    });
    expect(bob.messages).toHaveLength(1);
    bob.socket.close();
  });

  it("closes a writer's sockets on every replica when their sessions end", async () => {
    const carol = await socketOf(ids.carol);

    await notifySessionsEnded(dataSource, ids.carol);

    expect(await carol.closed).toMatchObject({ code: REALTIME_CLOSE.sessionsEnded });
  });

  it('listens again after losing its connection, and tells the browsers to read everything again', async () => {
    const bob: OpenedSocket = await socketOf(ids.bob);
    const [backend] = await listenerBackend();

    await query('SELECT pg_terminate_backend($1)', [backend.pid]);

    expect(JSON.parse(await bob.next())).toEqual({ type: 'resync' });
    expect(bridge.listening).toBe(true);
    const [replacement] = await listenerBackend();
    expect(replacement.pid).not.toBe(backend.pid);
    bob.socket.close();
  }, 15_000);
});
