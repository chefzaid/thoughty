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
 * Another member's entry the reader reaches only because its writer shows it in a diary shared with them (ADR 0027):
 * answered as in that diary (the first such one read with it, else none), never with its home or its other diaries,
 * which are its writer's own, and marked `linked`, as the reader only reads it.
 */
function throughLink(response: EntryResponseDto, entry: Entry, shared: ReadonlySet<number>): EntryResponseDto {
  const via = entry.extraDiaries?.find((link) => shared.has(link.diaryId));
  return {
    ...response,
    diary_id: via?.diaryId ?? null,
    diary_name: via?.diary?.name,
    diary_icon: via?.diary?.icon,
    diary_color: via?.diary?.color ?? undefined,
    linked: true,
  };
}

/** The other diaries the reader's own entry is shown in, when they were read with it (ADR 0027). */
function withAlsoIn(response: EntryResponseDto, entry: Entry, readerId: number): EntryResponseDto {
  if (!entry.extraDiaries || entry.userId !== readerId) return response;
  return { ...response, also_in: entry.extraDiaries.map((link) => link.diaryId).sort((a, b) => a - b) };
}

/**
 * How a read through `SharedDiaryAccessService.readScope` answers each entry: as `toEntryResponse`, with who wrote it
 * when it is in one of the diaries shared with the reader (`sharedDiaryIds`), or was left behind by a co-writer, or
 * is another member's shown there by its writer (`linked`, ADR 0027); the reader's own entries with their other
 * diaries (`also_in`) when read with them. The entries must be read with their writers (`ENTRY_AUTHOR_COLUMNS`).
 */
/** Whether the reader reaches another writer's entry only because it is shown in a diary shared with them (ADR 0027). */
export function throughLinkOnly(entry: Pick<Entry, 'userId' | 'diaryId'>, readerId: number, sharedDiaryIds: readonly number[]): boolean {
  return entry.userId !== readerId && !(entry.diaryId !== null && sharedDiaryIds.includes(entry.diaryId));
}

export function entryResponderFor(
  readerId: number,
  sharedDiaryIds: readonly number[],
): (entry: Entry) => EntryResponseDto {
  const shared = new Set(sharedDiaryIds);
  return (entry) => {
    const home = entry.diaryId !== null && shared.has(entry.diaryId);
    const linked = throughLinkOnly(entry, readerId, sharedDiaryIds);
    const response = withEntryAuthor(toEntryResponse(entry), entry, readerId, home || linked);
    return linked ? throughLink(response, entry, shared) : withAlsoIn(response, entry, readerId);
  };
}

/** Reads the entries `e` with the other diaries they are shown in (`also_in`, ADR 0027). */
export function joinEntryDiaries(qb: SelectQueryBuilder<Entry>): SelectQueryBuilder<Entry> {
  return qb.leftJoinAndSelect('e.extraDiaries', 'xd').leftJoinAndSelect('xd.diary', 'xdd');
}
