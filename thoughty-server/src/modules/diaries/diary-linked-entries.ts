import type { EntityManager } from 'typeorm';
import type { DiaryDeletionChoice } from './dto';

/** The writer's entries (out of the recycle bin) homed in the diary `$1` (`e`). */
const HOMED_HERE_SQL = 'e.diary_id = $1 AND e.user_id = $2 AND e.deleted_at IS NULL';
/** Whether the entry `e` is shown in another diary besides its home. */
const SHOWN_ELSEWHERE_SQL = 'EXISTS (SELECT 1 FROM entry_diaries x WHERE x.entry_id = e.id)';
/** The writer's entries (out of the recycle bin) homed elsewhere and shown in the diary `$1`. */
const SHOWN_HERE_SQL = `e.user_id = $2 AND e.deleted_at IS NULL AND e.diary_id <> $1
  AND EXISTS (SELECT 1 FROM entry_diaries x WHERE x.entry_id = e.id AND x.diary_id = $1)`;

/** How many of the writer's entries are only in the diary, and how many in it and in others too (ADR 0027). */
export async function countDiaryEntries(manager: EntityManager, diaryId: number, userId: number): Promise<{ onlyHere: number; alsoElsewhere: number }> {
  const [row] = (await manager.query(
    `SELECT COUNT(*) FILTER (WHERE ${HOMED_HERE_SQL} AND NOT ${SHOWN_ELSEWHERE_SQL})::int AS only_here,
            COUNT(*) FILTER (WHERE (${HOMED_HERE_SQL} AND ${SHOWN_ELSEWHERE_SQL}) OR (${SHOWN_HERE_SQL}))::int AS also_elsewhere
       FROM entries e
      WHERE e.user_id = $2 AND (e.diary_id = $1 OR EXISTS (SELECT 1 FROM entry_diaries y WHERE y.entry_id = e.id AND y.diary_id = $1))`,
    [diaryId, userId],
  )) as { only_here: number; also_elsewhere: number }[];
  return { onlyHere: Number(row?.only_here ?? 0), alsoElsewhere: Number(row?.also_elsewhere ?? 0) };
}

/**
 * Before the writer deletes the diary, settles their entries also in other diaries as they chose (ADR 0027):
 * `keep` gives each entry homed here a new home, the first of its other diaries that is the writer's own and unlocked
 * (in their order), else `defaultDiaryId`, still shown in the others; an entry shown here from another home just leaves
 * with the diary. `delete` sends both to the recycle bin, those homed here homed first in `defaultDiaryId`, so a restore
 * finds a diary. Entries only here are left for `binEntriesOnlyHere` and the caller.
 */
export async function settleEntriesShownElsewhere(
  manager: EntityManager,
  diaryId: number,
  userId: number,
  defaultDiaryId: number,
  choice: DiaryDeletionChoice,
): Promise<void> {
  if (choice === 'keep') {
    await manager.query(
      `UPDATE entries e
          SET diary_id = COALESCE((
                SELECT d.id FROM entry_diaries x JOIN diaries d ON d.id = x.diary_id
                 WHERE x.entry_id = e.id AND d.user_id = $2 AND NOT d.is_locked
                 ORDER BY d.position, d.created_at, d.id LIMIT 1), $3)
        WHERE ${HOMED_HERE_SQL} AND ${SHOWN_ELSEWHERE_SQL}`,
      [diaryId, userId, defaultDiaryId],
    );
    return;
  }
  const shownHere = (await manager.query(`SELECT e.id FROM entries e WHERE ${SHOWN_HERE_SQL}`, [diaryId, userId])) as { id: number }[];
  const homedHere = (await manager.query(
    `UPDATE entries e SET diary_id = $3 WHERE ${HOMED_HERE_SQL} AND ${SHOWN_ELSEWHERE_SQL} RETURNING e.id`,
    [diaryId, userId, defaultDiaryId],
  )) as [{ id: number }[], number];
  const ids = [...shownHere.map((row) => Number(row.id)), ...homedHere[0].map((row) => Number(row.id))];
  if (ids.length > 0) {
    await manager.query('UPDATE entries SET deleted_at = NOW() WHERE id = ANY($1::int[]) AND user_id = $2', [ids, userId]);
  }
}

/**
 * Sends the writer's entries only in the diary to the recycle bin, when they chose so on deleting it (ADR 0027). They
 * stay homed there for the caller, which then moves every entry of the diary, the recycle bin's too, to the default
 * diary, so a restore finds a diary.
 */
export async function binEntriesOnlyHere(manager: EntityManager, diaryId: number, userId: number): Promise<void> {
  await manager.query(`UPDATE entries e SET deleted_at = NOW() WHERE ${HOMED_HERE_SQL} AND NOT ${SHOWN_ELSEWHERE_SQL}`, [diaryId, userId]);
}
