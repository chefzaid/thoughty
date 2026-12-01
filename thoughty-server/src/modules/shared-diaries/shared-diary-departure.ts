import type { EntityManager } from 'typeorm';
import { DEFAULT_DIARY_OF_SQL } from './shared-diaries.sql';

/** What is about an entry and kept per writer, gone when the entry passes to the diary's owner. */
const WRITER_OWN_ENTRY_TABLES = [
  'entry_readers',
  'entry_reader_lists',
  'share_links',
  'shared_ai_chats',
  'ai_chat_histories',
  'entry_people',
  'time_capsules',
] as const;

/**
 * Entries that stay with their writer when they leave: a sealed time capsule, an entry locked behind their PIN and
 * an answer of their memoir, which no other member ever saw or which are part of the writer's own memoir.
 */
const KEPT_BY_WRITER_SQL = `(e.sealed_until IS NOT NULL OR e.is_locked
  OR EXISTS (SELECT 1 FROM memoir_answers ma WHERE ma.entry_id = e.id)
  OR EXISTS (SELECT 1 FROM memoir_photo_answers mpa WHERE mpa.entry_id = e.id))`;

/** Numbers the writer's entries of those days 1, 2, 3… again, closing the gaps the entries that left made. */
async function renumberDays(manager: EntityManager, userId: number, dates: string[]): Promise<void> {
  await manager.query(
    `UPDATE entries e SET index = r.position
       FROM (SELECT id, row_number() OVER (PARTITION BY date ORDER BY index, id)::int AS position
               FROM entries WHERE user_id = $1 AND date = ANY($2::date[]) AND deleted_at IS NULL) r
      WHERE e.id = r.id AND e.index <> r.position`,
    [userId, dates],
  );
}

/**
 * The writer's entries in the diary (the recycle bin's included) pass to its owner, as the diary is the owner's:
 * each remembers who wrote it, becomes private (it was shared by its writer, not by the owner) and loses what was
 * the writer's own about it (who it was shared with, links, AI chats, people, place, reread reminder, import reference),
 * and takes the next numbers of its day among the owner's entries. What stays with the writer goes to their default
 * diary first.
 */
async function handOverEntries(manager: EntityManager, diaryId: number, writerId: number, ownerId: number): Promise<void> {
  await manager.query(
    `UPDATE entries e SET diary_id = (${DEFAULT_DIARY_OF_SQL.replace('$1', '$2')})
      WHERE e.diary_id = $1 AND e.user_id = $2 AND ${KEPT_BY_WRITER_SQL}`,
    [diaryId, writerId],
  );
  const rows = (await manager.query(
    `SELECT id, to_char(date, 'YYYY-MM-DD') AS date FROM entries WHERE diary_id = $1 AND user_id = $2`,
    [diaryId, writerId],
  )) as { id: number; date: string }[];
  if (rows.length === 0) return;

  const ids = rows.map((row) => row.id);
  for (const table of WRITER_OWN_ENTRY_TABLES) {
    await manager.query(`DELETE FROM ${table} WHERE entry_id = ANY($1::int[])`, [ids]);
  }
  await manager.query('UPDATE attachments SET user_id = $2 WHERE entry_id = ANY($1::int[])', [ids, ownerId]);
  await manager.query('UPDATE entry_revisions SET user_id = $2 WHERE entry_id = ANY($1::int[])', [ids, ownerId]);
  await manager.query(
    `UPDATE entries e
        SET user_id = $2, former_author_id = $3, by_former_member = true, visibility = 'private', comment_policy = NULL,
            reread_on = NULL, is_pinned = false, import_ref = NULL, location_name = NULL, latitude = NULL,
            longitude = NULL, index = n.base + n.position
       FROM (SELECT x.id, row_number() OVER (PARTITION BY x.date ORDER BY x.index, x.id)::int AS position,
                    COALESCE((SELECT MAX(o.index) FROM entries o
                               WHERE o.user_id = $2 AND o.date = x.date AND o.deleted_at IS NULL), 0) AS base
               FROM entries x WHERE x.id = ANY($1::int[])) n
      WHERE e.id = n.id`,
    [ids, ownerId, writerId],
  );
  await renumberDays(manager, writerId, [...new Set(rows.map((row) => row.date))]);
}

/**
 * Takes the writer out of the diary, invited or active: a co-writer who leaves or whom the owner removes, or one
 * a block parts from the owner. What they wrote there stays in the diary as the owner's (ADR 0026).
 */
export async function leaveSharedDiary(manager: EntityManager, diaryId: number, writerId: number): Promise<void> {
  const [diary] = (await manager.query('SELECT user_id FROM diaries WHERE id = $1 FOR UPDATE', [diaryId])) as {
    user_id: number;
  }[];
  if (!diary || diary.user_id === writerId) return;
  await handOverEntries(manager, diaryId, writerId, diary.user_id);
  await manager.query('DELETE FROM diary_members WHERE diary_id = $1 AND user_id = $2', [diaryId, writerId]);
}

/**
 * Before the owner deletes a diary, each co-writer's entries in it (the recycle bin's included) go to that
 * co-writer's default diary, and the memberships go with the diary.
 */
export async function returnCoWritersEntries(manager: EntityManager, diaryId: number): Promise<void> {
  await manager.query(
    `UPDATE entries e
        SET diary_id = (SELECT d.id FROM diaries d WHERE d.user_id = e.user_id AND d.is_default ORDER BY d.id LIMIT 1)
      WHERE e.diary_id = $1 AND e.user_id <> (SELECT owner.user_id FROM diaries owner WHERE owner.id = $1)`,
    [diaryId],
  );
}

/**
 * A deleted account leaves every shared diary at once: the co-writers of its diaries get their entries back in
 * their own default diaries, and what it wrote in others' diaries goes to its own default diary, to be purged with
 * the account. Its invites, sent and received, go too.
 */
export async function leaveSharedDiariesOfDeletedAccount(manager: EntityManager, userId: number): Promise<void> {
  const owned = (await manager.query(
    `SELECT DISTINCT m.diary_id FROM diary_members m JOIN diaries d ON d.id = m.diary_id AND d.user_id = $1`,
    [userId],
  )) as { diary_id: number }[];
  for (const { diary_id: diaryId } of owned) {
    await returnCoWritersEntries(manager, diaryId);
    await manager.query('DELETE FROM diary_members WHERE diary_id = $1', [diaryId]);
  }
  await manager.query(
    `UPDATE entries e SET diary_id = (${DEFAULT_DIARY_OF_SQL})
      WHERE e.user_id = $1 AND e.diary_id IN (SELECT m.diary_id FROM diary_members m WHERE m.user_id = $1)`,
    [userId],
  );
  await manager.query('DELETE FROM diary_members WHERE user_id = $1', [userId]);
}

/**
 * A block parts the two writers in each other's diaries: the one blocked or blocking leaves every diary the other
 * owns, as if the owner removed them, both ways.
 */
export async function partBlockedWriters(manager: EntityManager, blockerId: number, blockedId: number): Promise<void> {
  const shared = (await manager.query(
    `SELECT m.diary_id, m.user_id FROM diary_members m JOIN diaries d ON d.id = m.diary_id
      WHERE (d.user_id = $1 AND m.user_id = $2) OR (d.user_id = $2 AND m.user_id = $1)`,
    [blockerId, blockedId],
  )) as { diary_id: number; user_id: number }[];
  for (const membership of shared) {
    await leaveSharedDiary(manager, membership.diary_id, membership.user_id);
  }
}
