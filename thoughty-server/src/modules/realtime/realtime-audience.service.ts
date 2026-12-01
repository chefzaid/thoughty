import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';
import { inFeedFor } from '@/common/entry-audience';

/** No block between the writers in `column` and `other`, either way. */
const notBlockedWith = (column: string, other: string) => `NOT EXISTS (
  SELECT 1 FROM user_blocks b
   WHERE (b.blocker_id = ${column} AND b.blocked_id = ${other})
      OR (b.blocker_id = ${other} AND b.blocked_id = ${column})
)`;

/**
 * Which of the writers connected to this replica an event about entries in the feed concerns, with one query per event
 * that only looks at those writers: a writer with many followers, or an entry with many comments, costs one
 * `NOTIFY` and one indexed query on each replica, never one per follower. The answer only decides who is told
 * that something changed; what they then read goes through the REST routes and every rule there.
 */
@Injectable()
export class RealtimeAudienceService {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  /**
   * Those of `connected` who follow `authorId` with an approved follow, and neither muted them nor have a block
   * with them either way, and whom the feed shows one of the entries just published (`entryIds`): every such
   * follower for a public entry, only the chosen ones for an entry shared with selected people.
   */
  async followersOf(
    authorId: number,
    entryIds: readonly number[],
    connected: readonly number[],
  ): Promise<number[]> {
    if (connected.length === 0 || entryIds.length === 0) return [];
    const rows = (await this.dataSource.query(
      `SELECT f.follower_id AS id
         FROM user_follows f
        WHERE f.followed_id = $1
          AND f.status = 'approved'
          AND f.follower_id = ANY($2::int[])
          AND NOT EXISTS (SELECT 1 FROM user_mutes m WHERE m.user_id = f.follower_id AND m.muted_id = $1)
          AND ${notBlockedWith('f.follower_id', '$1')}
          AND EXISTS (
            SELECT 1 FROM entries e
             WHERE e.id = ANY($3::int[]) AND e.user_id = $1 AND ${inFeedFor('e', 'f.follower_id')}
          )`,
      [authorId, connected, entryIds],
    )) as { id: number }[];
    return rows.map((row) => Number(row.id));
  }

  /**
   * Those of `connected` the entry concerns: its writer, and the writers who commented on it or on the AI chat shared
   * under it while the feed shows it to them (public, or shared with them; visible, unarchived, outside the recycle
   * bin) and they have no block with its writer. A commenter no longer chosen, or who stopped following, is no
   * longer told.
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
          AND ${inFeedFor('e', 'c.user_id')}
          AND ${notBlockedWith('c.user_id', 'e.user_id')}
       UNION
       SELECT DISTINCT sc.user_id
         FROM shared_ai_chat_comments sc
         JOIN shared_ai_chats ch ON ch.id = sc.shared_chat_id
         JOIN entries e ON e.id = ch.entry_id
        WHERE ch.entry_id = $1
          AND sc.user_id = ANY($2::int[])
          AND ${inFeedFor('e', 'sc.user_id')}
          AND ${notBlockedWith('sc.user_id', 'e.user_id')}`,
      [entryId, connected],
    )) as { id: number }[];
    return rows.map((row) => Number(row.id));
  }

  /**
   * Those of `connected` who are active members of the shared diary (ADR 0026) and have no block with `authorId`,
   * the writer of the entry that changed: whoever left, was removed or was only invited is not told, and neither is
   * a member who no longer reads that writer's entries.
   */
  async diaryEntriesAudience(diaryId: number, authorId: number, connected: readonly number[]): Promise<number[]> {
    if (connected.length === 0) return [];
    const rows = (await this.dataSource.query(
      `SELECT m.user_id AS id
         FROM diary_members m
        WHERE m.diary_id = $1
          AND m.status = 'active'
          AND m.user_id = ANY($3::int[])
          AND (m.user_id = $2 OR ${notBlockedWith('m.user_id', '$2')})`,
      [diaryId, authorId, connected],
    )) as { id: number }[];
    return rows.map((row) => Number(row.id));
  }

  /**
   * Those of `connected` a change of `userId`'s membership of the diary concerns: that writer (who joined, left or
   * was removed), and the diary's active members.
   */
  async diaryMembersAudience(diaryId: number, userId: number, connected: readonly number[]): Promise<number[]> {
    if (connected.length === 0) return [];
    const rows = (await this.dataSource.query(
      `SELECT $2::int AS id WHERE $2::int = ANY($3::int[])
       UNION
       SELECT m.user_id FROM diary_members m
        WHERE m.diary_id = $1 AND m.status = 'active' AND m.user_id = ANY($3::int[])`,
      [diaryId, userId, connected],
    )) as { id: number }[];
    return rows.map((row) => Number(row.id));
  }
}
