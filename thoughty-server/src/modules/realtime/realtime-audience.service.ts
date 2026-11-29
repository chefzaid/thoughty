import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';

/** No block between the writers in `column` and `other`, either way. */
const notBlockedWith = (column: string, other: string) => `NOT EXISTS (
  SELECT 1 FROM user_blocks b
   WHERE (b.blocker_id = ${column} AND b.blocked_id = ${other})
      OR (b.blocker_id = ${other} AND b.blocked_id = ${column})
)`;

/**
 * Which of the writers connected to this replica an event about public entries concerns, with one query per event
 * that only looks at those writers: a writer with many followers, or an entry with many comments, costs one
 * `NOTIFY` and one indexed query on each replica, never one per follower. The answer only decides who is told
 * that something changed; what they then read goes through the REST routes and every rule there.
 */
@Injectable()
export class RealtimeAudienceService {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  /**
   * Those of `connected` who follow `authorId` with an approved follow, and neither muted them nor have a block
   * with them either way: the feed shows them the author's new public entry.
   */
  async followersOf(authorId: number, connected: readonly number[]): Promise<number[]> {
    if (connected.length === 0) return [];
    const rows = (await this.dataSource.query(
      `SELECT f.follower_id AS id
         FROM user_follows f
        WHERE f.followed_id = $1
          AND f.status = 'approved'
          AND f.follower_id = ANY($2::int[])
          AND NOT EXISTS (SELECT 1 FROM user_mutes m WHERE m.user_id = f.follower_id AND m.muted_id = $1)
          AND ${notBlockedWith('f.follower_id', '$1')}`,
      [authorId, connected],
    )) as { id: number }[];
    return rows.map((row) => Number(row.id));
  }

  /**
   * Those of `connected` the public entry concerns: its writer, and the writers who commented on it while it is in
   * the feed (public, visible, unarchived, outside the recycle bin) and they have no block with its writer.
   */
  async entryAudience(entryId: number, connected: readonly number[]): Promise<number[]> {
    if (connected.length === 0) return [];
    const rows = (await this.dataSource.query(
      `SELECT e.user_id AS id FROM entries e WHERE e.id = $1 AND e.user_id = ANY($2::int[])
       UNION
       SELECT DISTINCT c.user_id
         FROM entry_comments c
         JOIN entries e ON e.id = c.entry_id
        WHERE c.entry_id = $1
          AND c.user_id = ANY($2::int[])
          AND e.visibility = 'public'
          AND e.moderation_status = 'visible'
          AND e.is_archived = false
          AND e.deleted_at IS NULL
          AND ${notBlockedWith('c.user_id', 'e.user_id')}`,
      [entryId, connected],
    )) as { id: number }[];
    return rows.map((row) => Number(row.id));
  }
}
