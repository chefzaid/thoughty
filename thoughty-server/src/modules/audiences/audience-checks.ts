import { BadRequestException, NotFoundException } from '@nestjs/common';
import { apiError } from '@/common/errors';
import type { RealtimeQueryRunner } from '@/common/realtime/realtime-events';
import { APPROVED_FOLLOWERS_SQL, OWN_LISTS_SQL } from './audiences.sql';

/** Ids without repeats, in the order first given. */
export const distinctIds = (ids: readonly number[]): number[] => [...new Set(ids)];

/**
 * Every writer named must be an approved follower of the writer `userId` (account not deleted, no block either
 * way); any other id answers `400 AUDIENCE_NOT_FOLLOWER`, whether the account exists or not.
 */
export async function assertApprovedFollowers(
  runner: RealtimeQueryRunner,
  userId: number,
  writerIds: readonly number[],
): Promise<void> {
  if (writerIds.length === 0) return;
  const rows = (await runner.query(APPROVED_FOLLOWERS_SQL, [userId, writerIds])) as unknown[];
  if (rows.length !== writerIds.length) {
    throw apiError(BadRequestException, 'AUDIENCE_NOT_FOLLOWER');
  }
}

/** Every list named must be the writer's own: any other answers `404 READER_LIST_NOT_FOUND`. */
export async function assertOwnLists(
  runner: RealtimeQueryRunner,
  userId: number,
  listIds: readonly number[],
): Promise<void> {
  if (listIds.length === 0) return;
  const rows = (await runner.query(OWN_LISTS_SQL, [userId, listIds])) as unknown[];
  if (rows.length !== listIds.length) {
    throw apiError(NotFoundException, 'READER_LIST_NOT_FOUND');
  }
}
