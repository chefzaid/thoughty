import { Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ThrottlerStorageService } from '@nestjs/throttler';
import type { HttpAdapterHost } from '@nestjs/core';
import type { Server } from 'node:http';
import { RATE_LIMITS } from '@/common/rate-limit.constants';
import type { RealtimeBridgeListener, RealtimeNotifyBridge } from './realtime-notify-bridge';
import { RealtimeAuthService } from './realtime-auth.service';
import { RealtimeGateway } from './realtime.gateway';
import { REALTIME_CLOSE, REALTIME_MAX_SOCKETS_PER_USER } from './realtime.constants';
import { connect, open, refusal, startHttpServer, waitFor } from './realtime.test-helpers';

const SECRET = 'gateway-spec-secret';

describe('RealtimeGateway', () => {
  const jwt = new JwtService({ secret: SECRET, signOptions: { expiresIn: '15m' } });
  const token = (userId: number, claims: Record<string, unknown> = {}) =>
    jwt.sign({ userId, ...claims });
  const accounts = { query: jest.fn() };
  let listener: RealtimeBridgeListener | null;
  const bridge = {
    start: jest.fn((given: RealtimeBridgeListener) => {
      listener = given;
    }),
    stop: jest.fn().mockResolvedValue(undefined),
  };
  const flags = { isEnabled: jest.fn() };
  const audience = { entryAudience: jest.fn(), followersOf: jest.fn(), diaryEntriesAudience: jest.fn(), diaryMembersAudience: jest.fn() };
  let storage: ThrottlerStorageService;
  let auth: RealtimeAuthService;
  let gateway: RealtimeGateway;
  let http: Awaited<ReturnType<typeof startHttpServer>>;

  const build = (server: Server | undefined) => {
    storage = new ThrottlerStorageService();
    auth = new RealtimeAuthService(jwt, accounts as never);
    const host = {
      httpAdapter: server ? { getHttpServer: () => server } : undefined,
    } as unknown as HttpAdapterHost;
    return new RealtimeGateway(
      host,
      auth,
      bridge as unknown as RealtimeNotifyBridge,
      flags as never,
      storage,
      audience as never,
    );
  };
  const tick = () => (gateway as unknown as { tick: () => Promise<void> }).tick();

  beforeEach(async () => {
    jest.clearAllMocks();
    listener = null;
    accounts.query.mockResolvedValue([{ '?column?': 1 }]);
    flags.isEnabled.mockResolvedValue(true);
    http = await startHttpServer();
    gateway = build(http.server);
    gateway.onApplicationBootstrap();
  });

  afterEach(async () => {
    await gateway.beforeApplicationShutdown();
    storage.onApplicationShutdown();
    await http.close();
  });

  it('opens a socket for a signed-in writer and tells them only about their own conversations', async () => {
    const bob = await open(http.baseUrl, { token: token(2) });
    const carol = await open(http.baseUrl, { token: token(3) });

    expect(bob.protocol).toBe('thoughty.v1');
    expect(accounts.query).toHaveBeenCalledWith(expect.stringContaining('deleted_at IS NULL'), [2]);
    expect(bridge.start).toHaveBeenCalledTimes(1);
    expect(gateway.openSockets()).toBe(2);

    listener?.onEvent({ type: 'conversation', conversationId: 7, userIds: [1, 2] });
    // Only that something changed in the conversation: no message, name or count
    expect(JSON.parse(await bob.next())).toEqual({ type: 'conversation', conversationId: 7 });

    listener?.onResync();
    expect(JSON.parse(await bob.next())).toEqual({ type: 'resync' });
    expect(JSON.parse(await carol.next())).toEqual({ type: 'resync' });
    expect(carol.messages).toHaveLength(1);
  });

  it("tells a writer about their own notifications, and finds an entry's or an author's audience among its sockets", async () => {
    const bob = await open(http.baseUrl, { token: token(2) });
    const carol = await open(http.baseUrl, { token: token(3) });

    listener?.onEvent({ type: 'activity', userId: 2 });
    expect(JSON.parse(await bob.next())).toEqual({ type: 'activity' });

    audience.entryAudience.mockResolvedValueOnce([3]);
    listener?.onEvent({ type: 'entry', entryId: 8 });
    // Only which entry changed: no comment, like or count
    expect(JSON.parse(await carol.next())).toEqual({ type: 'entry', entryId: 8 });
    expect(audience.entryAudience).toHaveBeenCalledWith(8, [2, 3]);

    audience.followersOf.mockResolvedValueOnce([2]);
    listener?.onEvent({ type: 'published', authorId: 5, entryIds: [9] });
    // Not even who published
    expect(JSON.parse(await bob.next())).toEqual({ type: 'feed' });
    expect(audience.followersOf).toHaveBeenCalledWith(5, [9], [2, 3]);
    expect(bob.messages).toHaveLength(2);
    expect(carol.messages).toHaveLength(1);
  });

  it('tells the members a shared diary’s change concerns which diary changed, while shared diaries are on', async () => {
    listener?.onEvent({ type: 'diaryEntries', diaryId: 7, authorId: 5 });
    expect(audience.diaryEntriesAudience).not.toHaveBeenCalled();
    const bob = await open(http.baseUrl, { token: token(2) });
    const carol = await open(http.baseUrl, { token: token(3) });

    audience.diaryEntriesAudience.mockResolvedValueOnce([2]);
    listener?.onEvent({ type: 'diaryEntries', diaryId: 7, authorId: 5 });
    // Not who wrote, nor which entry
    expect(JSON.parse(await bob.next())).toEqual({ type: 'diary', diaryId: 7 });
    expect(audience.diaryEntriesAudience).toHaveBeenCalledWith(7, 5, [2, 3]);

    audience.diaryMembersAudience.mockResolvedValueOnce([3]);
    listener?.onEvent({ type: 'diaryMembers', diaryId: 7, userId: 3 });
    expect(JSON.parse(await carol.next())).toEqual({ type: 'diary', diaryId: 7 });
    expect(audience.diaryMembersAudience).toHaveBeenCalledWith(7, 3, [2, 3]);

    flags.isEnabled.mockImplementation(async (flag: string) => flag !== 'sharedDiaries');
    listener?.onEvent({ type: 'diaryEntries', diaryId: 7, authorId: 5 });
    await waitFor(() => flags.isEnabled.mock.calls.some(([flag]) => flag === 'sharedDiaries'));
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(audience.diaryEntriesAudience).toHaveBeenCalledTimes(1);
    expect(bob.messages).toHaveLength(1);
    expect(carol.messages).toHaveLength(1);
  });

  it('asks nothing while no one is connected, and loses only the push when the lookup fails', async () => {
    listener?.onEvent({ type: 'published', authorId: 5, entryIds: [9] });
    expect(audience.followersOf).not.toHaveBeenCalled();

    const warned = jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    const bob = await open(http.baseUrl, { token: token(2) });
    audience.entryAudience.mockRejectedValueOnce(new Error('database down'));
    listener?.onEvent({ type: 'entry', entryId: 8 });
    await waitFor(() => warned.mock.calls.length > 0);
    expect(warned).toHaveBeenCalledWith(
      'Real-time audience lookup failed',
      expect.objectContaining({ errorMessage: 'database down' }),
    );
    audience.entryAudience.mockRejectedValueOnce('down');
    listener?.onEvent({ type: 'entry', entryId: 8 });
    await waitFor(() => warned.mock.calls.length > 1);
    expect(warned.mock.calls[1][1]).toMatchObject({ errorName: 'UnknownError', errorMessage: 'down' });
    expect(bob.socket.readyState).toBe(bob.socket.OPEN);
    expect(bob.messages).toEqual([]);
    warned.mockRestore();
  });

  it.each([
    ['another path', { path: '/api/other' }, 404, 'NOT_FOUND'],
    ['no token', { token: null }, 401, 'UNAUTHORIZED'],
    ['a token without the protocol', { protocols: [`thoughty.auth.${'x'}`] }, 401, 'UNAUTHORIZED'],
    [
      'a forged token',
      { token: new JwtService({ secret: 'other' }).sign({ userId: 2 }) },
      401,
      'UNAUTHORIZED',
    ],
    ['an expired token', { token: 'expired' }, 401, 'UNAUTHORIZED'],
    ['a token naming no writer', { token: 'anonymous' }, 401, 'AUTH_INVALID_TOKEN'],
    ['another site', { token: 'valid', origin: 'https://evil.example' }, 403, 'FORBIDDEN'],
    ['no origin', { token: 'valid', origin: '' }, 403, 'FORBIDDEN'],
  ])('refuses %s before any socket exists', async (_label, options, status, code) => {
    const given = { ...options } as Record<string, unknown>;
    if (given.token === 'valid') given.token = token(2);
    if (given.token === 'expired') given.token = jwt.sign({ userId: 2 }, { expiresIn: -10 });
    if (given.token === 'anonymous') given.token = jwt.sign({ email: 'a@example.com' });
    if (given.origin === '') given.headers = { Origin: '' };

    await expect(refusal(http.baseUrl, given)).resolves.toMatchObject({ status, code });
    expect(gateway.openSockets()).toBe(0);
  });

  it('refuses a deleted account and a switched-off public sharing', async () => {
    accounts.query.mockResolvedValueOnce([]);
    await expect(refusal(http.baseUrl, { token: token(2) })).resolves.toMatchObject({
      status: 403,
      code: 'AUTH_ACCOUNT_DELETED',
    });

    flags.isEnabled.mockResolvedValue(false);
    await expect(refusal(http.baseUrl, { token: token(2) })).resolves.toMatchObject({
      status: 503,
      code: 'FEATURE_DISABLED',
    });
    expect(flags.isEnabled).toHaveBeenCalledWith('publicSharing');
  });

  it('answers a failure while checking as a server error, without crashing', async () => {
    const logged = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    accounts.query.mockRejectedValueOnce(new Error('database down'));

    await expect(refusal(http.baseUrl, { token: token(2) })).resolves.toMatchObject({
      status: 500,
      code: 'INTERNAL_ERROR',
    });
    expect(logged).toHaveBeenCalledWith(
      'Real-time upgrade failed',
      expect.objectContaining({ errorMessage: 'database down' }),
    );
    logged.mockRestore();
  });

  it('limits the open sockets of one writer and how often they connect', async () => {
    const sockets = [];
    for (let index = 0; index < REALTIME_MAX_SOCKETS_PER_USER; index += 1) {
      sockets.push(await open(http.baseUrl, { token: token(2) }));
    }
    await expect(refusal(http.baseUrl, { token: token(2) })).resolves.toMatchObject({
      status: 429,
    });
    // Another writer is not affected
    await open(http.baseUrl, { token: token(3) });

    for (const opened of sockets) opened.socket.close();
    await waitFor(() => gateway.openSockets(2) === 0);
    const { limit, ttl } = RATE_LIMITS.realtimeConnect;
    for (let index = 0; index < limit; index += 1) {
      await storage.increment('realtime:account:2', ttl, limit, ttl, 'realtimeConnect');
    }
    const refused = await refusal(http.baseUrl, { token: token(2) });
    expect(refused).toMatchObject({ status: 429, code: 'RATE_LIMITED' });
    expect(Number(refused.headers['retry-after'])).toBeGreaterThan(0);
  });

  it('answers pings and closes a socket that sends anything else', async () => {
    const bob = await open(http.baseUrl, { token: token(2) });
    bob.socket.send('ping');
    expect(await bob.next()).toBe('pong');

    bob.socket.send('hello');
    expect(await bob.closed).toMatchObject({ code: REALTIME_CLOSE.policyViolation });

    const binary = await open(http.baseUrl, { token: token(2) });
    binary.socket.send(Buffer.from('ping'));
    expect(await binary.closed).toMatchObject({ code: REALTIME_CLOSE.policyViolation });

    const flood = await open(http.baseUrl, { token: token(2) });
    for (let index = 0; index < 6; index += 1) flood.socket.send('ping');
    expect(await flood.closed).toMatchObject({ code: REALTIME_CLOSE.policyViolation });
    expect(flood.messages).toEqual(['pong', 'pong', 'pong', 'pong', 'pong']);
  });

  it('closes a socket whose frame is larger than a ping allows', async () => {
    const bob = await open(http.baseUrl, { token: token(2) });
    bob.socket.send('x'.repeat(65));

    expect(await bob.closed).toMatchObject({ code: 1009 });
  });

  it("closes a writer's sockets when their sessions end, and refuses the tokens issued before", async () => {
    const issuedBefore = token(2);
    const bob = await open(http.baseUrl, { token: issuedBefore });
    const carol = await open(http.baseUrl, { token: token(3) });
    const now = Math.floor(Date.now() / 1000);

    listener?.onEvent({ type: 'sessions', userId: 2, at: now + 1 });

    expect(await bob.closed).toMatchObject({ code: REALTIME_CLOSE.sessionsEnded });
    expect(carol.socket.readyState).toBe(carol.socket.OPEN);
    await expect(refusal(http.baseUrl, { token: issuedBefore })).resolves.toMatchObject({
      status: 401,
    });
    // A session still signed in refreshes and comes back
    await open(http.baseUrl, { token: token(2, { iat: now + 1 }) });
  });

  it('closes a socket when its access token expires', async () => {
    const bob = await open(http.baseUrl, { token: jwt.sign({ userId: 2 }, { expiresIn: 1 }) });

    expect(await bob.closed).toMatchObject({ code: REALTIME_CLOSE.tokenExpired });
  });

  it('drops a socket that stopped answering pings, and keeps the others', async () => {
    const silent = await open(http.baseUrl, { token: token(2), autoPong: false });
    const answering = await open(http.baseUrl, { token: token(3) });

    await tick();
    await new Promise((resolve) => setTimeout(resolve, 50));
    await tick();

    expect(await silent.closed).toMatchObject({ code: 1006 });
    expect(answering.socket.readyState).toBe(answering.socket.OPEN);
  });

  it('closes every socket once public sharing is switched off', async () => {
    const bob = await open(http.baseUrl, { token: token(2) });
    flags.isEnabled.mockResolvedValue(false);

    await tick();

    expect(await bob.closed).toMatchObject({ code: REALTIME_CLOSE.featureDisabled });
  });

  it('closes its sockets and stops listening when the API stops', async () => {
    const bob = await open(http.baseUrl, { token: token(2) });

    await gateway.beforeApplicationShutdown();

    expect(await bob.closed).toMatchObject({ code: REALTIME_CLOSE.goingAway });
    expect(bridge.stop).toHaveBeenCalled();
    expect(gateway.openSockets()).toBe(0);
    // No upgrade is taken any more: the request reaches the plain HTTP server
    await expect(connect(http.baseUrl, { token: token(2) })).resolves.toMatchObject({
      status: 404,
      body: '',
    });
  });

  it('starts nothing in a process without an HTTP server (the worker)', async () => {
    jest.clearAllMocks();
    const worker = build(undefined);

    worker.onApplicationBootstrap();

    expect(bridge.start).not.toHaveBeenCalled();
    await worker.beforeApplicationShutdown();
  });
});
