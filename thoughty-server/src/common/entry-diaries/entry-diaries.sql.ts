import { Raw, type FindOperator } from 'typeorm';

/**
 * Which diaries an entry shows in (ADR 0027), as SQL every read narrowed to a diary shares. An entry's home is
 * `entries.diary_id`; `entry_diaries` holds the other diaries it is shown in. A link counts only while neither the
 * entry's home nor that diary is locked: a locked diary's entries show nowhere else, and it shows no other entry.
 */

/** The link rule on the entries `alias` and a link `link` joined to its diary `linkDiary`. */
function linkShownSql(alias: string, link: string, linkDiary: string): string {
  return `NOT ${alias}.diary_locked AND NOT ${linkDiary}.is_locked AND ${link}.entry_id = ${alias}.id`;
}

/**
 * The entries `alias` that are in the diary `diary` (a bound parameter or a column): homed there, or shown there.
 * An `EXISTS`, so a read of all diaries never counts an entry twice.
 */
export function entryInDiarySql(alias: string, diary: string): string {
  return `(${alias}.diary_id = ${diary} OR EXISTS (
    SELECT 1 FROM entry_diaries ied JOIN diaries idd ON idd.id = ied.diary_id
     WHERE ied.diary_id = ${diary} AND ${linkShownSql(alias, 'ied', 'idd')}))`;
}

/**
 * Every diary the entry `alias` is in, one row each (`diary_id`): its home, and the other diaries it shows in. For
 * `CROSS JOIN LATERAL (…) shown(diary_id)`, where each diary of the entry counts it once (writing goals).
 */
export function entryDiaryIdsSql(alias: string): string {
  return `SELECT ${alias}.diary_id
    UNION
    SELECT sed.diary_id FROM entry_diaries sed JOIN diaries sdd ON sdd.id = sed.diary_id
     WHERE ${linkShownSql(alias, 'sed', 'sdd')}`;
}

/**
 * The entries `alias` shown (not homed) in one of the diaries `diaryIds` (a bound `integer[]`): the diaries shared with a
 * reader, which are never locked (ADR 0026), so only the home's lock is read.
 */
export function shownInDiariesSql(alias: string, diaryIds: string): string {
  return `EXISTS (SELECT 1 FROM entry_diaries sle
     WHERE sle.entry_id = ${alias}.id AND sle.diary_id = ANY(CAST(${diaryIds} AS integer[])) AND NOT ${alias}.diary_locked)`;
}

/**
 * The same for TypeORM `find` options on entries: spread into a `where` to keep the entries in the diary `diaryId`,
 * homed or shown there, or nothing without a diary.
 */
export function entryInDiaryWhere(diaryId: number | null | undefined): { id?: FindOperator<number> } {
  if (diaryId == null) return {};
  return {
    id: Raw((id) => `${id} IN (SELECT ide.id FROM entries ide WHERE ${entryInDiarySql('ide', ':inDiaryId')})`, { inDiaryId: diaryId }),
  };
}
