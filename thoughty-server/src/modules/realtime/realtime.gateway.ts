import {
  type BeforeApplicationShutdown,
  Injectable,
  Logger,
  type OnApplicationBootstrap,
} from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import { InjectThrottlerStorage, type ThrottlerStorage } from '@nestjs/throttler';
import type { IncomingMessage, Server } from 'node:http';
import type { Duplex } from 'node:stream';
import { WebSocket, WebSocketServer, type RawData } from 'ws';
import { FeatureFlagsService } from '@/common/feature-flags/feature-flags.service';
import { RATE_LIMITS } from '@/common/rate-limit.constants';
import type { RealtimeEvent } from '@/common/realtime/realtime-events';
import { RealtimeAudienceService } from './realtime-audience.service';
import { RealtimeAuthService } from './realtime-auth.service';
import { RealtimeRejection, requestPath, writeRejection } from './realtime-handshake';
import { RealtimeNotifyBridge } from './realtime-notify-bridge';
import {
  REALTIME_CLIENT_PING,
  REALTIME_CLIENT_PINGS_PER_HEARTBEAT,
  REALTIME_CLOSE,
  REALTIME_HEARTBEAT_MS,
  REALTIME_MAX_PAYLOAD_BYTES,
  REALTIME_MAX_SOCKETS,
  REALTIME_MAX_SOCKETS_PER_USER,
  REALTIME_PATH,
  REALTIME_PROTOCOL,
  REALTIME_SERVER_PONG,
  type RealtimeIdentity,
} from './realtime.constants';

interface LiveSocket {
  socket: WebSocket;
  userId: number;
  /** Whether it answered since the last heartbeat. */
  alive: boolean;
  /** Its pings since the last heartbeat. */
  pings: number;
  /** Closes it when its access token expires. */
  expiry: NodeJS.Timeout;
}

/** `setTimeout` waits at most this long (about 24.8 days). */
const MAX_TIMER_MS = 2 ** 31 - 1;
/** How long sockets get to close when the API stops, before they are cut. */
export const SHUTDOWN_CLOSE_MS = 1_000;

/**
 * The real-time socket at `/api/realtime`: a signed-in writer's browser opens it and is told when one of their
 * conversations changed, `{"type":"conversation","conversationId":N}`, when their notifications did,
 * `{"type":"activity"}`, when the comments or likes of an entry in their feed they wrote or commented on did,
 * `{"type":"entry","entryId":N}`, when a writer they follow published an entry the feed shows them (public, or
 * shared with them), `{"type":"feed"}`, when an entry or a member of a diary shared with them changed (ADR 0026),
 * `{"type":"diary","diaryId":N}`, or to
 * read everything again after this replica missed events, `{"type":"resync"}`. It carries no message, name,
 * entry or count; the browser reads those through the REST routes. Events reach every replica through PostgreSQL (`RealtimeNotifyBridge`).
 *
 * Each upgrade is checked before any socket exists: the path, the origin, the `publicSharing` flag, the access
 * token, the account's connection rate, the account itself and the open sockets. A refusal is a plain HTTP
 * answer. The client may send only `ping` (answered `pong`); anything else closes the socket.
 */
@Injectable()
export class RealtimeGateway implements OnApplicationBootstrap, BeforeApplicationShutdown {
  private readonly logger = new Logger(RealtimeGateway.name);
  private readonly byUser = new Map<number, Set<LiveSocket>>();
  private readonly pending = new Set<Promise<void>>();
  private total = 0;
  private server: Server | null = null;
  private wss: WebSocketServer | null = null;
  private heartbeat: NodeJS.Timeout | null = null;
  private readonly onUpgrade = (request: IncomingMessage, socket: Duplex, head: Buffer): void => {
    void this.upgrade(request, socket, head);
  };

  constructor(
    private readonly adapterHost: HttpAdapterHost,
    private readonly auth: RealtimeAuthService,
    private readonly bridge: RealtimeNotifyBridge,
    private readonly featureFlags: FeatureFlagsService,
    @InjectThrottlerStorage() private readonly storage: ThrottlerStorage,
    private readonly audience: RealtimeAudienceService,
  ) {}

  /** Starts with the HTTP server only: the worker process, which has none, opens no socket and no `LISTEN`. */
  onApplicationBootstrap(): void {
    const server = this.adapterHost.httpAdapter?.getHttpServer() as Server | undefined;
    if (!server) return;
    this.server = server;
    this.wss = new WebSocketServer({
      noServer: true,
      clientTracking: false,
      perMessageDeflate: false,
      maxPayload: REALTIME_MAX_PAYLOAD_BYTES,
      handleProtocols: (protocols) =>
        protocols.has(REALTIME_PROTOCOL) ? REALTIME_PROTOCOL : false,
    });
    server.on('upgrade', this.onUpgrade);
    this.heartbeat = setInterval(() => void this.tick(), REALTIME_HEARTBEAT_MS);
    this.heartbeat.unref();
    this.bridge.start({
      onEvent: (event) => this.dispatch(event),
      onResync: () => this.resyncAll(),
    });
  }

  /** Closes every socket before the HTTP server stops (it would otherwise wait for them), then the `LISTEN`. */
  async beforeApplicationShutdown(): Promise<void> {
    if (this.heartbeat) clearInterval(this.heartbeat);
    this.heartbeat = null;
    this.server?.off('upgrade', this.onUpgrade);
    const open = this.allSockets();
    for (const live of open) live.socket.close(REALTIME_CLOSE.goingAway, 'Server shutting down');
    const deadline = Date.now() + SHUTDOWN_CLOSE_MS;
    while (this.total > 0 && Date.now() < deadline) {
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
    for (const live of this.allSockets()) live.socket.terminate();
    this.wss?.close();
    this.wss = null;
    await this.bridge.stop();
    await this.whenIdle();
  }

  /** Waits until every in-flight audience lookup started by `dispatch` has settled. */
  async whenIdle(): Promise<void> {
    while (this.pending.size > 0) {
      await Promise.all([...this.pending]);
    }
  }

  private track(work: Promise<void>): void {
    const tracked = work.finally(() => {
      this.pending.delete(tracked);
    });
    this.pending.add(tracked);
  }

  /** How many sockets are open on this replica, for one writer or in all. */
  openSockets(userId?: number): number {
    return userId === undefined ? this.total : (this.byUser.get(userId)?.size ?? 0);
  }

  private async upgrade(request: IncomingMessage, socket: Duplex, head: Buffer): Promise<void> {
    // A connection reset while it is checked must not crash the process
    socket.on('error', () => socket.destroy());
    try {
      if (requestPath(request) !== REALTIME_PATH) throw new RealtimeRejection(404, 'NOT_FOUND');
      this.auth.checkOrigin(request);
      if (!(await this.featureFlags.isEnabled('publicSharing'))) {
        throw new RealtimeRejection(503, 'FEATURE_DISABLED');
      }
      const identity = this.auth.verifyToken(request);
      await this.countConnection(identity.userId);
      await this.auth.checkAccount(identity.userId);
      const wss = this.wss;
      if (socket.destroyed || !wss) return;
      // Checked and taken in one go, with no wait between, so two upgrades at once cannot both pass
      this.checkCapacity(identity.userId);
      wss.handleUpgrade(request, socket, head, (ws) => this.accept(ws, identity));
    } catch (error) {
      if (!(error instanceof RealtimeRejection)) {
        this.logger.error('Real-time upgrade failed', {
          errorName: error instanceof Error ? error.name : 'UnknownError',
          errorMessage: error instanceof Error ? error.message : String(error),
        });
      }
      writeRejection(
        socket,
        error instanceof RealtimeRejection ? error : new RealtimeRejection(500, 'INTERNAL_ERROR'),
      );
    }
  }

  /** Counts the connection against the writer's rate, shared by every replica when Redis is configured. */
  private async countConnection(userId: number): Promise<void> {
    const { limit, ttl } = RATE_LIMITS.realtimeConnect;
    const { isBlocked, timeToBlockExpire } = await this.storage.increment(
      `realtime:account:${userId}`,
      ttl,
      limit,
      ttl,
      'realtimeConnect',
    );
    if (isBlocked) {
      throw new RealtimeRejection(429, 'RATE_LIMITED', {
        'Retry-After': String(timeToBlockExpire),
      });
    }
  }

  private checkCapacity(userId: number): void {
    if (this.total >= REALTIME_MAX_SOCKETS) throw new RealtimeRejection(503, 'SERVICE_UNAVAILABLE');
    if (this.openSockets(userId) >= REALTIME_MAX_SOCKETS_PER_USER) {
      throw new RealtimeRejection(429, 'RATE_LIMITED');
    }
  }

  private accept(socket: WebSocket, { userId, expiresAt }: RealtimeIdentity): void {
    const live: LiveSocket = {
      socket,
      userId,
      alive: true,
      pings: 0,
      expiry: setTimeout(
        () => socket.close(REALTIME_CLOSE.tokenExpired, 'Access token expired'),
        Math.min(MAX_TIMER_MS, Math.max(0, expiresAt - Date.now())),
      ),
    };
    live.expiry.unref();
    const sockets = this.byUser.get(userId) ?? new Set<LiveSocket>();
    sockets.add(live);
    this.byUser.set(userId, sockets);
    this.total += 1;
    socket.on('pong', () => {
      live.alive = true;
    });
    socket.on('message', (data, isBinary) => this.receive(live, data, isBinary));
    socket.on('error', () => socket.terminate());
    socket.on('close', () => this.forget(live));
  }

  /** The only thing a client may send is `ping`, a few times per heartbeat. */
  private receive(live: LiveSocket, data: RawData, isBinary: boolean): void {
    const ping = !isBinary && data.toString() === REALTIME_CLIENT_PING;
    if (!ping || live.pings >= REALTIME_CLIENT_PINGS_PER_HEARTBEAT) {
      live.socket.close(REALTIME_CLOSE.policyViolation, 'Only pings are accepted');
      return;
    }
    live.pings += 1;
    live.alive = true;
    live.socket.send(REALTIME_SERVER_PONG);
  }

  private forget(live: LiveSocket): void {
    clearTimeout(live.expiry);
    const sockets = this.byUser.get(live.userId);
    if (!sockets?.delete(live)) return;
    this.total -= 1;
    if (sockets.size === 0) this.byUser.delete(live.userId);
  }

  private allSockets(): LiveSocket[] {
    return [...this.byUser.values()].flatMap((sockets) => [...sockets]);
  }

  /** Delivers an event from any replica to this replica's sockets. */
  dispatch(event: RealtimeEvent): void {
    switch (event.type) {
      case 'sessions':
        this.auth.noteSessionsEnded(event.userId, event.at);
        for (const live of this.byUser.get(event.userId) ?? []) {
          live.socket.close(REALTIME_CLOSE.sessionsEnded, 'Sessions ended');
        }
        return;
      case 'conversation':
        this.sendTo(event.userIds, { type: 'conversation', conversationId: event.conversationId });
        return;
      case 'activity':
        this.sendTo([event.userId], { type: 'activity' });
        return;
      case 'entry':
        this.track(
          this.sendToAudience(
            (connected) => this.audience.entryAudience(event.entryId, connected),
            { type: 'entry', entryId: event.entryId },
          ),
        );
        return;
      case 'published':
        this.track(
          this.sendToAudience(
            (connected) => this.audience.followersOf(event.authorId, event.entryIds, connected),
            { type: 'feed' },
          ),
        );
        return;
      case 'diaryEntries':
        this.track(
          this.sendToDiary(event.diaryId, (connected) =>
            this.audience.diaryEntriesAudience(event.diaryId, event.authorId, connected),
          ),
        );
        return;
      default:
        this.track(
          this.sendToDiary(event.diaryId, (connected) =>
            this.audience.diaryMembersAudience(event.diaryId, event.userId, connected),
          ),
        );
    }
  }

  /**
   * Tells the writers a change in a shared diary concerns, `{"type":"diary","diaryId":N}`, while shared diaries are
   * on; they read its entries and members again through the REST routes.
   */
  private async sendToDiary(diaryId: number, find: (connected: number[]) => Promise<number[]>): Promise<void> {
    if (this.byUser.size === 0 || !(await this.featureFlags.isEnabled('sharedDiaries'))) return;
    await this.sendToAudience(find, { type: 'diary', diaryId });
  }

  private sendTo(userIds: readonly number[], payload: object): void {
    const message = JSON.stringify(payload);
    for (const userId of userIds) {
      for (const live of this.byUser.get(userId) ?? []) this.send(live, message);
    }
  }

  /**
   * Finds which of this replica's writers an event concerns, with one query over them, and tells them. Nothing is
   * asked while no one is connected; a failed query loses that push, which the slow polling covers.
   */
  private async sendToAudience(
    find: (connected: number[]) => Promise<number[]>,
    payload: object,
  ): Promise<void> {
    if (this.byUser.size === 0) return;
    try {
      this.sendTo(await find([...this.byUser.keys()]), payload);
    } catch (error) {
      this.logger.warn('Real-time audience lookup failed', {
        errorName: error instanceof Error ? error.name : 'UnknownError',
        errorMessage: error instanceof Error ? error.message : String(error),
      });
    }
  }

  private resyncAll(): void {
    const message = JSON.stringify({ type: 'resync' });
    for (const live of this.allSockets()) this.send(live, message);
  }

  private send(live: LiveSocket, message: string): void {
    if (live.socket.readyState === WebSocket.OPEN) live.socket.send(message);
  }

  /**
   * Drops the sockets that did not answer the last ping and pings the others, closes them all when public
   * sharing has been switched off, and forgets revocations no token can predate any more.
   */
  private async tick(): Promise<void> {
    for (const live of this.allSockets()) {
      if (!live.alive) {
        live.socket.terminate();
        continue;
      }
      live.alive = false;
      live.pings = 0;
      live.socket.ping();
    }
    this.auth.forgetOldRevocations();
    if (this.total > 0 && !(await this.featureFlags.isEnabled('publicSharing'))) {
      for (const live of this.allSockets()) {
        live.socket.close(REALTIME_CLOSE.featureDisabled, 'Public sharing is switched off');
      }
    }
  }
}
