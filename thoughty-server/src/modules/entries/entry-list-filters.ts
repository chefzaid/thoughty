import type { ObjectLiteral, SelectQueryBuilder } from 'typeorm';
import type { Entry } from '@/database/entities';
import { hideLockedEntries } from '@/common/content-lock';
import { entryInDiarySql } from '@/common/entry-diaries';
import type { EntryFilterQueryDto } from './dto';
import { escapeLikePattern } from './entry-search-query';
import type { PreparedEntrySearch } from './entry-search.service';

/** The first day of the month after `YYYY-MM`, as `YYYY-MM-DD`. */
function nextMonthStart(month: string): string {
  const [year, monthNumber] = month.split('-').map(Number);
  return monthNumber === 12
    ? `${year + 1}-01-01`
    : `${year}-${String(monthNumber + 1).padStart(2, '0')}-01`;
}

/** Narrows a query on entries aliased `e` to the days of one month (`YYYY-MM`). */
export function applyEntryMonthFilter(qb: SelectQueryBuilder<Entry>, month: string): void {
  qb.andWhere('e.date >= :monthStart AND e.date < :nextMonthStart', {
    monthStart: `${month}-01`,
    nextMonthStart: nextMonthStart(month),
  });
}

/** At most this many entry IDs (a meaning search's matches) narrow a request. */
const MAX_FILTER_ENTRY_IDS = 50;

/** The distinct entry IDs of an `ids` filter, in the order given, at most fifty. */
export function parseEntryIdsFilter(ids: string | undefined): number[] {
  return ids
    ? [...new Set(ids.split(',').map((id) => Number.parseInt(id, 10)))].slice(0, MAX_FILTER_ENTRY_IDS)
    : [];
}

/**
 * Narrows a query on entries aliased `e` to those matching a prepared word search in their title, text or
 * tags (never their mood or feelings), and sets the `searchQuery` parameter the ranking reads.
 */
export function applyEntrySearchMatch<T extends ObjectLiteral>(
  qb: SelectQueryBuilder<T>,
  prepared: PreparedEntrySearch,
): void {
  if (prepared.kind === 'text') {
    // Titles and tags are part of the search vector; an exact tag name still matches when it holds
    // nothing PostgreSQL reads as a word.
    qb.andWhere('(e.search_vector @@ CAST(:searchQuery AS tsquery) OR e.tags @> :searchTags)', {
      searchQuery: prepared.matchQuery,
      searchTags: [prepared.text],
    });
    return;
  }
  qb.andWhere('(e.content ILIKE :searchPattern OR e.title ILIKE :searchPattern OR e.tags @> :searchTags)', {
    searchPattern: `%${escapeLikePattern(prepared.text)}%`,
    searchTags: [prepared.text],
  });
}

/**
 * Narrows a query on entries aliased `e` to the journal filters: the given IDs, the prepared search,
 * tags, visibility, diary, favorites, archive state, mood, life era and person. The caller scopes it to the
 * writer (`userId`) and orders it; entries in the recycle bin are left out by the entity's soft delete. A
 * filter that reads what a locked entry holds (its words, tags, mood, mentions, or a meaning search's IDs)
 * leaves the writer's locked entries out unless the request is unlocked, so matching never tells of them.
 */
export function applyEntryListFilters(
  qb: SelectQueryBuilder<Entry>,
  query: EntryFilterQueryDto,
  prepared: PreparedEntrySearch | null,
  userId: number,
): void {
  const { ids, tags, visibility, diaryId, favorites, archiveStatus, mood, eraId, personId } = query;
  if (prepared || ids || tags?.trim() || mood || personId) {
    hideLockedEntries(qb, userId);
  }

  const entryIds = parseEntryIdsFilter(ids);
  if (entryIds.length > 0) {
    qb.andWhere('e.id IN (:...entryIds)', { entryIds });
  }

  if (prepared) {
    applyEntrySearchMatch(qb, prepared);
  }

  const tagList = (tags ?? '')
    .split(',')
    .map((tag) => tag.trim())
    .filter(Boolean);
  if (tagList.length > 0) {
    qb.andWhere('e.tags @> :tagList', { tagList });
  }

  if (visibility === 'public' || visibility === 'private' || visibility === 'selected') {
    qb.andWhere('e.visibility = :visibility', { visibility });
  }

  if (diaryId) {
    // Homed in the diary or shown there (ADR 0027)
    qb.andWhere(entryInDiarySql('e', ':diaryId'), { diaryId });
  }

  if (favorites) {
    qb.andWhere('e.is_favorite = true');
  }

  if (archiveStatus === 'active') {
    qb.andWhere('e.is_archived = false');
  } else if (archiveStatus === 'archived') {
    qb.andWhere('e.is_archived = true');
  }

  if (mood === 'any') {
    qb.andWhere('e.mood IS NOT NULL');
  } else if (mood === 'none') {
    qb.andWhere('e.mood IS NULL');
  } else if (mood) {
    qb.andWhere('e.mood IN (:...moods)', { moods: [...new Set(mood.split(',').map(Number))] });
  }

  if (eraId) {
    // Only the entry owner's era counts, so another writer's era ID matches nothing
    qb.andWhere(
      `EXISTS (SELECT 1 FROM life_eras era WHERE era.id = :eraId AND era.user_id = e.user_id
        AND e.date >= era.start_date AND (era.end_date IS NULL OR e.date <= era.end_date))`,
      { eraId },
    );
  }

  if (personId) {
    // Links join only a writer's entries to their own people, so another writer's person matches nothing
    qb.andWhere('EXISTS (SELECT 1 FROM entry_people ep WHERE ep.entry_id = e.id AND ep.person_id = :personId)', { personId });
  }
}

/**
 * The relevance of an entry to a word search, as the journal list ranks results: tag matches weigh more
 * than content matches, and ts_rank's normalization 1 keeps long entries from winning by length alone.
 * Entries that hold the last word whole rank above those that only hold a longer word it starts. It reads
 * the `searchQuery` parameter `applyEntryListFilters` sets, and sets `exactQuery` on the query when needed.
 */
export function entrySearchRank(
  qb: SelectQueryBuilder<Entry>,
  prepared: Extract<PreparedEntrySearch, { kind: 'text' }>,
): string {
  const matchRank = 'ts_rank(e.search_vector, CAST(:searchQuery AS tsquery), 1)';
  if (!prepared.exactQuery) {
    return matchRank;
  }
  qb.setParameter('exactQuery', prepared.exactQuery);
  return `${matchRank} + ts_rank(e.search_vector, CAST(:exactQuery AS tsquery), 1)`;
}
