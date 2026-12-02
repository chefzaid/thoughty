import { entryInDiarySql } from '@/common/entry-diaries';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, type SelectQueryBuilder } from 'typeorm';
import { apiError } from '@/common/errors';
import { EMBEDDED_BOOK_IMAGE_TYPES, embeddedBookImageCondition, stripMarkdown } from '@/common/utils';
import { type Diary, Entry, type BookVersionSource } from '@/database/entities';
import { applyEntryListFilters, EntrySearchService } from '@/modules/entries';
import { SavedSearchesService, savedSearchBookScopeKey, toSavedSearchEntryFilters } from '@/modules/saved-searches';
import {
  MAX_PICKED_BOOK_ENTRIES,
  type BookPickedEntriesResponseDto,
  type BookQueryDto,
  type BookSourceKind,
} from './dto';
import { readableEntrySql } from '@/common/content-lock';
import { entryWriterName, withoutOthersPlace } from '@/common/shared-diaries';
import { joinEntryAuthors } from '@/modules/entries/entry-author';
import {
  entryReadScope as entryReadScopeOf,
  SharedDiaryAccessService,
  type EntryReadScope,
} from '@/modules/shared-diaries/shared-diary-access.service';

/** The entries a book is built from, where they came from, and the title it takes when given none. */
export interface BookEntrySelection {
  entries: Entry[];
  source: BookVersionSource;
  defaultTitle?: string;
  /**
   * Each entry's writer by its ID, when the book holds other members' entries of a shared diary its writer owns (ADR
   * 0026, slice 4): the book names who wrote each of them, null for a former member whose account is gone.
   */
  writers?: Map<number, string | null>;
}

const EXCERPT_LENGTH = 140;

/**
 * The distinct entry IDs of a hand-picked book, in the order given. Refused when there are none
 * or more than one book holds.
 */
export function parsePickedEntryIds(raw: string | undefined): number[] {
  const ids = [...new Set((raw ?? '').split(',').map(Number).filter((id) => Number.isInteger(id) && id > 0))];
  if (ids.length === 0) {
    throw apiError(BadRequestException, 'BOOK_PICKED_ENTRIES_REQUIRED');
  }
  if (ids.length > MAX_PICKED_BOOK_ENTRIES) {
    throw apiError(
      BadRequestException,
      'BOOK_PICKED_ENTRIES_LIMIT',
      `A book can hold at most ${MAX_PICKED_BOOK_ENTRIES} picked entries`,
    );
  }
  return ids;
}

/** The version history a book belongs to: one per diary (or all diaries), per saved search, and one for hand-picked books. */
export function bookScopeKey(source: BookSourceKind | undefined, diaryId?: number, savedSearchId?: number): string {
  if (source === 'savedSearch') {
    if (!savedSearchId) {
      throw apiError(BadRequestException, 'BOOK_SAVED_SEARCH_REQUIRED');
    }
    return savedSearchBookScopeKey(savedSearchId);
  }
  if (source === 'entries') {
    return 'picked';
  }
  return diaryId ? `diary:${diaryId}` : 'all';
}

/**
 * Selects a book's entries from its source: the journal (a diary or all of them, a date range,
 * archived entries left out), a saved search (its stored filters, applied here as the journal
 * applies them), or entries picked by hand. Every source reads the writer's own entries, and the entity's soft
 * delete leaves out the recycle bin. The owner of a shared diary alone makes a book of it whole (ADR 0026, slice 4):
 * its journal, and the entries picked from it, hold every member's entries the owner may reach, never another
 * member's sealed or locked one, and without another member's place.
 */
@Injectable()
export class BookEntrySourceService {
  constructor(
    @InjectRepository(Entry)
    private readonly entryRepository: Repository<Entry>,
    private readonly savedSearches: SavedSearchesService,
    private readonly entrySearch: EntrySearchService,
    private readonly sharedDiaries: SharedDiaryAccessService,
  ) {}

  async select(userId: number, query: BookQueryDto): Promise<BookEntrySelection> {
    switch (query.source ?? 'journal') {
      case 'savedSearch':
        return this.fromSavedSearch(userId, query);
      case 'entries':
        return this.fromPickedEntries(userId, query);
      default:
        return this.fromJournal(userId, query);
    }
  }

  /** The picked entries the writer still has, by date, and the IDs that are gone. */
  async describePickedEntries(userId: number, rawIds: string): Promise<BookPickedEntriesResponseDto> {
    const ids = parsePickedEntryIds(rawIds);
    const scope = await this.pickedScope(userId);
    const entries = await this.entryRepository
      .createQueryBuilder('e')
      .leftJoinAndSelect('e.diary', 'd')
      .where(scope.where, scope.parameters)
      .andWhere('e.id IN (:...ids)', { ids })
      .andWhere('e.sealed_until IS NULL')
      .andWhere(readableEntrySql(userId))
      .orderBy('e.date', 'ASC')
      .addOrderBy('e.index', 'ASC')
      .getMany();

    const found = new Set(entries.map((entry) => entry.id));
    return {
      entries: entries.map((entry) => ({
        id: entry.id,
        date: String(entry.date).slice(0, 10),
        title: entry.title ?? null,
        excerpt: excerpt(entry.content),
        diaryId: entry.diaryId ?? null,
        diaryName: entry.diary?.name ?? null,
        isArchived: entry.isArchived,
      })),
      missingIds: ids.filter((id) => !found.has(id)),
    };
  }

  /**
   * The writer's entries for a book; sealed time capsules stay out of books until they open, and locked
   * entries unless the request is unlocked (a picked one then reads as unavailable).
   */
  private baseQuery(userId: number, query: BookQueryDto, scope: EntryReadScope = ownScope(userId)): SelectQueryBuilder<Entry> {
    const qb = this.entryRepository
      .createQueryBuilder('e')
      .where(scope.where, scope.parameters)
      .andWhere('e.sealed_until IS NULL')
      .andWhere(readableEntrySql(userId))
      .orderBy('e.date', 'ASC')
      .addOrderBy('e.index', 'ASC');
    if (query.embedImages === true) {
      qb.leftJoinAndSelect(
        'e.attachments',
        'bookAttachment',
        embeddedBookImageCondition('bookAttachment'),
        { imageTypes: EMBEDDED_BOOK_IMAGE_TYPES },
      ).addOrderBy('bookAttachment.created_at', 'ASC');
    }
    return scope.sharedDiaryIds.length > 0 ? joinEntryAuthors(qb) : qb;
  }

  /** The book's entries, and their writers when it holds other members' entries. */
  private async read(userId: number, qb: SelectQueryBuilder<Entry>, scope: EntryReadScope): Promise<Pick<BookEntrySelection, 'entries' | 'writers'>> {
    const loaded = await qb.getMany();
    if (scope.sharedDiaryIds.length === 0) {
      return { entries: loaded };
    }
    return {
      entries: loaded.map((entry) => withoutOthersPlace(entry, userId)),
      writers: new Map(loaded.map((entry) => [entry.id, entryWriterName(entry)])),
    };
  }

  /** What picked entries may hold: the writer's own, and every member's of the shared diaries they own. */
  private async pickedScope(userId: number): Promise<EntryReadScope> {
    return entryReadScopeOf(userId, await this.sharedDiaries.ownedSharedDiaryIds(userId));
  }

  private async fromJournal(userId: number, query: BookQueryDto): Promise<BookEntrySelection> {
    const scope = await this.sharedDiaries.wholeDiaryScope(userId, query.diaryId);
    const qb = this.baseQuery(userId, query, scope).andWhere('e.is_archived = false');
    if (query.diaryId) {
      qb.andWhere(entryInDiarySql('e', ':diaryId'), { diaryId: query.diaryId });
    }
    if (query.dateFrom) {
      qb.andWhere('e.date >= :dateFrom', { dateFrom: query.dateFrom });
    }
    if (query.dateTo) {
      qb.andWhere('e.date <= :dateTo', { dateTo: query.dateTo });
    }

    const [diary, read] = await Promise.all([this.resolveDiary(userId, query.diaryId), this.read(userId, qb, scope)]);
    return {
      ...read,
      source: { kind: 'journal', diaryId: query.diaryId ?? null },
      defaultTitle: diary?.name,
    };
  }

  private async fromSavedSearch(userId: number, query: BookQueryDto): Promise<BookEntrySelection> {
    if (!query.savedSearchId) {
      throw apiError(BadRequestException, 'BOOK_SAVED_SEARCH_REQUIRED');
    }
    const saved = await this.savedSearches.findOwn(userId, query.savedSearchId);
    const search = saved.filters.search.trim();
    if (search && saved.filters.searchMode === 'semantic') {
      throw apiError(BadRequestException, 'BOOK_SAVED_SEARCH_SEMANTIC');
    }

    const qb = this.baseQuery(userId, query);
    const { filters, date } = toSavedSearchEntryFilters(saved);
    applyEntryListFilters(qb, filters, search ? await this.entrySearch.prepare(search) : null, userId);
    if (date) {
      qb.andWhere('e.date = :date', { date });
    }

    return {
      entries: await qb.getMany(),
      source: { kind: 'savedSearch', savedSearchId: saved.id, savedSearchName: saved.name },
      defaultTitle: saved.name,
    };
  }

  private async fromPickedEntries(userId: number, query: BookQueryDto): Promise<BookEntrySelection> {
    const entryIds = parsePickedEntryIds(query.entryIds);
    const scope = await this.pickedScope(userId);
    const read = await this.read(userId, this.baseQuery(userId, query, scope).andWhere('e.id IN (:...entryIds)', { entryIds }), scope);
    if (new Set(read.entries.map((entry) => entry.id)).size !== entryIds.length) {
      throw apiError(BadRequestException, 'BOOK_PICKED_ENTRIES_UNAVAILABLE');
    }
    return { ...read, source: { kind: 'entries', entryIds } };
  }

  /** The book's diary: the writer's own, or one shared with them, of which the book holds their own entries. */
  private async resolveDiary(userId: number, diaryId?: number): Promise<Pick<Diary, 'id' | 'name'> | null> {
    if (!diaryId) {
      return null;
    }
    const diary = await this.sharedDiaries.readableDiary(userId, diaryId);
    if (!diary) {
      throw apiError(NotFoundException, 'DIARY_NOT_FOUND');
    }
    return diary;
  }
}

/** The writer's own entries only. */
function ownScope(userId: number): EntryReadScope {
  return entryReadScopeOf(userId, []);
}

/** The first words of an entry as plain text on one line. */
function excerpt(content: string): string {
  const text = stripMarkdown(content).replaceAll(/\s+/g, ' ').trim();
  return text.length > EXCERPT_LENGTH ? `${text.slice(0, EXCERPT_LENGTH - 1).trimEnd()}…` : text;
}
