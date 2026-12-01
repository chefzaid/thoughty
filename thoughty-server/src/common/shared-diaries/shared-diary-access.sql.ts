/**
 * Who reaches an entry through a shared diary (ADR 0026), as SQL every service shares. Each function takes the
 * entries' alias and the reader as a bound parameter (`:userId` in a query builder, `$1` in hand-written SQL).
 */

/** The diaries the reader is an active member of, as owner or co-writer. */
export function memberDiaryIdsSql(reader: string): string {
  return `SELECT sdm.diary_id FROM diary_members sdm WHERE sdm.user_id = ${reader} AND sdm.status = 'active'`;
}

/**
 * Another member's entry the reader may read and work on: in a diary they are an active member of, neither a
 * sealed time capsule nor locked behind its writer's PIN, and by no writer blocked either way.
 */
export function sharedEntrySql(alias: string, reader: string): string {
  return `(${alias}.diary_id IN (${memberDiaryIdsSql(reader)})
    AND ${alias}.sealed_until IS NULL
    AND NOT (${alias}.is_locked OR ${alias}.diary_locked)
    AND NOT EXISTS (
      SELECT 1 FROM user_blocks sdb
       WHERE (sdb.blocker_id = ${reader} AND sdb.blocked_id = ${alias}.user_id)
          OR (sdb.blocker_id = ${alias}.user_id AND sdb.blocked_id = ${reader})
    ))`;
}

/** The entries the reader may work on: their own, and other members' entries in a diary shared with them. */
export function entryAccessSql(alias: string, reader: string): string {
  return `(${alias}.user_id = ${reader} OR ${sharedEntrySql(alias, reader)})`;
}

/** Whether the diary `diary` has a member besides its owner, active or invited: then it is shared. */
export function diaryIsSharedSql(diary: string): string {
  return `EXISTS (SELECT 1 FROM diary_members sds WHERE sds.diary_id = ${diary} AND sds.role = 'coWriter')`;
}
