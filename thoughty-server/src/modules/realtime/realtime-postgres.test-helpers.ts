import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { HttpAdapterHost } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { ThrottlerStorageService } from '@nestjs/throttler';
import type { PostgresTestDatabase } from '@/database/postgres-test-database.test-helpers';
import { RealtimeAudienceService } from './realtime-audience.service';
import { RealtimeAuthService } from './realtime-auth.service';
import { RealtimeNotifyBridge } from './realtime-notify-bridge';
import { RealtimeGateway } from './realtime.gateway';
import { open, startHttpServer, waitFor, type OpenedSocket } from './realtime.test-helpers';

export interface RealtimeOnPostgres {
  bridge: RealtimeNotifyBridge;
  gateway: RealtimeGateway;
  /** Opens a socket as the writer, with a fresh access token. */
  socketOf: (userId: number) => Promise<OpenedSocket>;
  stop: () => Promise<void>;
}

/**
 * The real-time socket of one API replica on a test database: its own `LISTEN` connection, the gateway on a plain
 * HTTP server, and public sharing on. What a spec writes through the database reaches it only through `NOTIFY`, as
 * a write on another replica would.
 */
export async function startRealtimeOnPostgres(
  database: PostgresTestDatabase,
): Promise<RealtimeOnPostgres> {
  const jwt = new JwtService({ secret: 'realtime-integration', signOptions: { expiresIn: '15m' } });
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
  const http = await startHttpServer();
  const bridge = new RealtimeNotifyBridge(config);
  const storage = new ThrottlerStorageService();
  const gateway = new RealtimeGateway(
    { httpAdapter: { getHttpServer: () => http.server } } as unknown as HttpAdapterHost,
    new RealtimeAuthService(jwt, database.dataSource),
    bridge,
    { isEnabled: jest.fn().mockResolvedValue(true) } as never,
    storage,
    new RealtimeAudienceService(database.dataSource),
  );
  gateway.onApplicationBootstrap();
  await waitFor(() => bridge.listening);
  return {
    bridge,
    gateway,
    socketOf: (userId) => open(http.baseUrl, { token: jwt.sign({ userId }) }),
    stop: async () => {
      await gateway.beforeApplicationShutdown();
      storage.onApplicationShutdown();
      await http.close();
    },
  };
}
