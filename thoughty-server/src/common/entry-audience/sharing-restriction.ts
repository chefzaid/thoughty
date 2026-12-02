import { ForbiddenException } from '@nestjs/common';
import { apiError } from '@/common/errors';
import { outOfPublicFeed, sharingRestricted } from './entry-audience.sql';

/** Anything that runs a query: a repository, an entity manager or a query runner. */
export interface SharingQueryRunner {
  query(sql: string, parameters?: unknown[]): Promise<unknown>;
}

/** Whether moderation keeps the writer from sharing right now (suspended until later, or banned). */
export async function isSharingRestricted(runner: SharingQueryRunner, userId: number): Promise<boolean> {
  const rows = (await runner.query(`SELECT 1 FROM users u WHERE u.id = $1 AND ${sharingRestricted('u')}`, [
    userId,
  ])) as unknown[];
  return rows.length > 0;
}

/**
 * A writer moderation suspended or banned from sharing may not make an entry public or share it with selected
 * people, nor comment on anyone's entry: `403 SHARING_RESTRICTED`. Writing privately goes on as before.
 */
export async function assertMayShare(runner: SharingQueryRunner, userId: number): Promise<void> {
  if (await isSharingRestricted(runner, userId)) {
    throw apiError(ForbiddenException, 'SHARING_RESTRICTED');
  }
}

/** Whether the writer turned **Share in the public feed** off (ADR 0028). */
export async function isOutOfPublicFeed(runner: SharingQueryRunner, userId: number): Promise<boolean> {
  const rows = (await runner.query(`SELECT 1 FROM users u WHERE u.id = $1 AND ${outOfPublicFeed('u')}`, [
    userId,
  ])) as unknown[];
  return rows.length > 0;
}

/**
 * A writer who turned **Share in the public feed** off may not make an entry or a diary's default public:
 * `403 PUBLIC_FEED_OFF`. Sharing with selected people goes on as before.
 */
export async function assertInPublicFeed(runner: SharingQueryRunner, userId: number): Promise<void> {
  if (await isOutOfPublicFeed(runner, userId)) {
    throw apiError(ForbiddenException, 'PUBLIC_FEED_OFF');
  }
}
