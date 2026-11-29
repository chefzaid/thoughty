import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectDataSource } from '@nestjs/typeorm';
import type { IncomingMessage } from 'node:http';
import type { DataSource } from 'typeorm';
import { getCorsOrigins } from '@/common/security/cors-origins';
import { RealtimeRejection, readOfferedToken } from './realtime-handshake';
import { REALTIME_REVOCATION_MEMORY_MS, type RealtimeIdentity } from './realtime.constants';

interface AccessTokenClaims {
  userId?: unknown;
  iat?: unknown;
  exp?: unknown;
}

/**
 * Who opens a socket: a browser on one of the web app's origins (`CORS_ORIGIN`), with the same access token
 * the REST routes take (signed with `JWT_SECRET`, unexpired), for an account that is not deleted, and not
 * issued before the account's sessions were last revoked on any replica.
 */
@Injectable()
export class RealtimeAuthService {
  private readonly allowedOrigins = new Set(getCorsOrigins());
  /** When each writer's sessions were last revoked, in seconds, as the access token's `iat` counts. */
  private readonly revokedAt = new Map<number, number>();

  constructor(
    private readonly jwtService: JwtService,
    @InjectDataSource() private readonly dataSource: DataSource,
  ) {}

  /** Refuses a browser on another site (cross-site WebSocket hijacking) and clients that send no origin. */
  checkOrigin(request: IncomingMessage): void {
    const origin = request.headers.origin;
    if (!origin || !this.allowedOrigins.has(origin)) {
      throw new RealtimeRejection(403, 'FORBIDDEN');
    }
  }

  /** The identity of a valid, unexpired, unrevoked access token offered as a subprotocol. */
  verifyToken(request: IncomingMessage): RealtimeIdentity {
    const token = readOfferedToken(request);
    if (!token) throw new RealtimeRejection(401, 'UNAUTHORIZED');
    let claims: AccessTokenClaims;
    try {
      claims = this.jwtService.verify<AccessTokenClaims>(token);
    } catch {
      throw new RealtimeRejection(401, 'UNAUTHORIZED');
    }
    const { userId, iat, exp } = claims;
    if (!Number.isInteger(userId) || (userId as number) <= 0 || !Number.isInteger(exp)) {
      throw new RealtimeRejection(401, 'AUTH_INVALID_TOKEN');
    }
    const revokedAt = this.revokedAt.get(userId as number);
    if (revokedAt !== undefined && (!Number.isInteger(iat) || (iat as number) < revokedAt)) {
      throw new RealtimeRejection(401, 'UNAUTHORIZED');
    }
    return { userId: userId as number, expiresAt: (exp as number) * 1000 };
  }

  /** Refuses an account that is deleted (or gone) though its access token has not expired yet. */
  async checkAccount(userId: number): Promise<void> {
    const rows = (await this.dataSource.query(
      'SELECT 1 FROM users WHERE id = $1 AND deleted_at IS NULL',
      [userId],
    )) as unknown[];
    if (rows.length === 0) throw new RealtimeRejection(403, 'AUTH_ACCOUNT_DELETED');
  }

  /** Remembers that the writer's sessions ended at `at` (seconds): older access tokens open no socket. */
  noteSessionsEnded(userId: number, at: number): void {
    this.revokedAt.set(userId, Math.max(at, this.revokedAt.get(userId) ?? 0));
  }

  /** Forgets revocations older than any access token still valid. */
  forgetOldRevocations(now = Date.now()): void {
    const oldest = (now - REALTIME_REVOCATION_MEMORY_MS) / 1000;
    for (const [userId, at] of this.revokedAt) {
      if (at < oldest) this.revokedAt.delete(userId);
    }
  }
}
