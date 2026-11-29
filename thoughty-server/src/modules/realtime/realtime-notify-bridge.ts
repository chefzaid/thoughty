import { Inject, Injectable, Logger, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Client, type ClientConfig, type Notification } from 'pg';
import {
  parseRealtimeEvent,
  REALTIME_CHANNEL,
  type RealtimeEvent,
} from '@/common/realtime/realtime-events';
import { buildPostgresPrimaryConnection } from '@/database/postgres-connection-options';

/** The part of `pg.Client` the bridge uses, so a spec can hand it a fake. */
export interface ListenClient {
  connect(): Promise<unknown>;
  query(sql: string): Promise<unknown>;
  end(): Promise<void>;
  on(event: 'notification', listener: (message: Notification) => void): unknown;
  on(event: 'error', listener: (error: Error) => void): unknown;
  on(event: 'end', listener: () => void): unknown;
  removeAllListeners(): unknown;
}

export type ListenClientFactory = (config: ClientConfig) => ListenClient;
export const REALTIME_LISTEN_CLIENT_FACTORY = Symbol('REALTIME_LISTEN_CLIENT_FACTORY');

export interface RealtimeBridgeListener {
  onEvent(event: RealtimeEvent): void;
  /** The connection came back after a loss: events sent meanwhile were missed. */
  onResync(): void;
}

/** The first wait before connecting again, doubled after each failure up to the longest. */
export const LISTEN_RETRY_MIN_MS = 1_000;
export const LISTEN_RETRY_MAX_MS = 30_000;
/** How often the connection is checked: a connection lost without a word is noticed within this. */
export const LISTEN_CHECK_MS = 60_000;

/**
 * The replica's one dedicated PostgreSQL connection that `LISTEN`s on the real-time channel, outside the
 * TypeORM pool (a pooled connection would be handed to queries and lose the `LISTEN`). It goes to the primary,
 * where every `NOTIFY` is sent, connects again with backoff when lost, and says so, since what was sent while it
 * was away is gone.
 */
@Injectable()
export class RealtimeNotifyBridge {
  private readonly logger = new Logger(RealtimeNotifyBridge.name);
  private readonly config: ClientConfig;
  private client: ListenClient | null = null;
  private listener: RealtimeBridgeListener | null = null;
  private retryTimer: NodeJS.Timeout | null = null;
  private checkTimer: NodeJS.Timeout | null = null;
  private failures = 0;
  private connectedBefore = false;

  constructor(
    configService: ConfigService,
    @Optional()
    @Inject(REALTIME_LISTEN_CLIENT_FACTORY)
    private readonly createClient: ListenClientFactory = (config) => new Client(config),
  ) {
    const primary = buildPostgresPrimaryConnection({
      POSTGRES_HOST: configService.get<string>('POSTGRES_HOST'),
      POSTGRES_PORT: configService.get<string>('POSTGRES_PORT'),
      POSTGRES_USER: configService.get<string>('POSTGRES_USER'),
      POSTGRES_PASSWORD: configService.get<string>('POSTGRES_PASSWORD'),
      POSTGRES_DB: configService.get<string>('POSTGRES_DB'),
    });
    this.config = {
      host: primary.host,
      port: primary.port,
      user: primary.username,
      password: primary.password,
      database: primary.database,
      application_name: 'thoughty-realtime',
      keepAlive: true,
    };
  }

  /** Starts listening, for good until `stop`; failures are retried, never thrown. */
  start(listener: RealtimeBridgeListener): void {
    if (this.listener) return;
    this.listener = listener;
    this.checkTimer = setInterval(() => void this.check(), LISTEN_CHECK_MS);
    this.checkTimer.unref();
    void this.connect();
  }

  async stop(): Promise<void> {
    this.listener = null;
    if (this.retryTimer) clearTimeout(this.retryTimer);
    if (this.checkTimer) clearInterval(this.checkTimer);
    this.retryTimer = null;
    this.checkTimer = null;
    const client = this.client;
    this.client = null;
    if (client) await retire(client);
  }

  /** Whether the connection is up and listening. */
  get listening(): boolean {
    return this.client !== null;
  }

  private async connect(): Promise<void> {
    this.retryTimer = null;
    if (!this.listener) return;
    const client = this.createClient(this.config);
    client.on('notification', (message) => this.deliver(message));
    client.on('error', (error) => this.lose(client, error));
    client.on('end', () => this.lose(client));
    try {
      await client.connect();
      await client.query(`LISTEN ${REALTIME_CHANNEL}`);
    } catch (error) {
      this.lose(client, error);
      return;
    }
    if (!this.listener) {
      await retire(client);
      return;
    }
    this.client = client;
    this.failures = 0;
    if (this.connectedBefore) {
      this.logger.log('Real-time notifications listening again');
      this.listener.onResync();
    }
    this.connectedBefore = true;
  }

  private deliver(message: Notification): void {
    if (message.channel !== REALTIME_CHANNEL) return;
    const event = parseRealtimeEvent(message.payload);
    if (event) this.listener?.onEvent(event);
  }

  /** A failed check means the connection is gone even if the socket did not say so. */
  private async check(): Promise<void> {
    const client = this.client;
    if (!client) return;
    try {
      await client.query('SELECT 1');
    } catch (error) {
      this.lose(client, error);
    }
  }

  private lose(client: ListenClient, error?: unknown): void {
    void retire(client);
    // A late error after the connection was lost and replaced changes nothing more
    if (this.client !== null && this.client !== client) return;
    this.client = null;
    if (!this.listener || this.retryTimer) return;
    const delay = Math.min(LISTEN_RETRY_MAX_MS, LISTEN_RETRY_MIN_MS * 2 ** this.failures);
    this.failures += 1;
    this.logger.warn('Real-time notifications connection lost', {
      errorName: error instanceof Error ? error.name : undefined,
      errorMessage: error instanceof Error ? error.message : undefined,
      retryInMs: delay,
    });
    this.retryTimer = setTimeout(() => void this.connect(), delay);
    this.retryTimer.unref();
  }
}

/** Ends a connection that is no longer used; whatever it still reports is ignored, errors included. */
async function retire(client: ListenClient): Promise<void> {
  client.removeAllListeners();
  client.on('error', () => undefined);
  await client.end().catch(() => undefined);
}
