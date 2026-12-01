import type { SelectQueryBuilder } from 'typeorm';
import type { Entry } from '@/database/entities';
import type { EntryAuthorDto, EntryResponseDto } from './dto';
import { toEntryResponse } from './entry-response.mapper';

/** The writer columns a list reads with an entry (`e.user` as `au`, `e.formerAuthor` as `fa`): nothing more. */
export const ENTRY_AUTHOR_COLUMNS = ['au.id', 'au.username', 'au.avatarUrl', 'fa.id', 'fa.username', 'fa.avatarUrl'];

/** Reads the entries `e` with their writers' columns (`ENTRY_AUTHOR_COLUMNS`), for `entryAuthorOf`. */
export function joinEntryAuthors(qb: SelectQueryBuilder<Entry>): SelectQueryBuilder<Entry> {
  return qb.leftJoin('e.user', 'au').leftJoin('e.formerAuthor', 'fa').addSelect(ENTRY_AUTHOR_COLUMNS);
}

/** Who wrote the entry, for the reader: the co-writer who left it behind, or its writer. */
export function entryAuthorOf(entry: Entry, readerId: number): EntryAuthorDto {
  if (entry.byFormerMember) {
    const former = entry.formerAuthor ?? null;
    return {
      id: former?.id ?? null,
      username: former?.username ?? null,
      avatarUrl: former?.avatarUrl ?? null,
      you: false,
      formerMember: true,
    };
  }
  return {
    id: entry.userId,
    username: entry.user?.username ?? null,
    avatarUrl: entry.user?.avatarUrl ?? null,
    you: entry.userId === readerId,
    formerMember: false,
  };
}

/**
 * The entry as a shared diary's list shows it to the reader (ADR 0026): with who wrote it, and without another
 * member's place and reread day, which are that writer's own. Outside a shared diary, only an entry a co-writer
 * left behind says who wrote it.
 */
export function withEntryAuthor(response: EntryResponseDto, entry: Entry, readerId: number, sharedView: boolean): EntryResponseDto {
  if (!sharedView && !entry.byFormerMember) {
    return response;
  }
  const author = entryAuthorOf(entry, readerId);
  return author.you || entry.userId === readerId
    ? { ...response, author }
    : { ...response, author, location: null, reread_on: null };
}

/**
 * How a read through `SharedDiaryAccessService.readScope` answers each entry: as `toEntryResponse`, with who wrote it
 * when it is in one of the diaries shared with the reader (`sharedDiaryIds`), or was left behind by a co-writer. The
 * entries must be read with their writers (`ENTRY_AUTHOR_COLUMNS`).
 */
export function entryResponderFor(
  readerId: number,
  sharedDiaryIds: readonly number[],
): (entry: Entry) => EntryResponseDto {
  const shared = new Set(sharedDiaryIds);
  return (entry) => withEntryAuthor(toEntryResponse(entry), entry, readerId, entry.diaryId !== null && shared.has(entry.diaryId));
}
