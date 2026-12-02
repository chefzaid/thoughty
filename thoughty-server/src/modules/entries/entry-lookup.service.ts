import { Injectable, NotFoundException } from '@nestjs/common';
import { apiError } from '@/common/errors';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Entry } from '@/database/entities';
import { addSameDayOrder } from '@/common/utils';
import { assertEntryUnlocked, hideLockedEntries } from '@/common/content-lock';
import { GetFirstEntryQueryDto, GetEntryByDateQueryDto, EntryBacklinksResponseDto } from './dto';
import { entryContentReferencesTarget } from './entry-references.util';
import { applyEntryListFilters, applyEntryMonthFilter } from './entry-list-filters';
import { EntrySearchService } from './entry-search.service';
import { SharedDiaryAccessService, entryReadScope } from '@/modules/shared-diaries/shared-diary-access.service';
import { ENTRY_AUTHOR_COLUMNS, entryAuthorOf, joinEntryDiaries, throughLinkOnly } from './entry-author';

/**
 * Finding one entry in the journal: the first entry of a year or month, an entry by its date and
 * same-day index (or id), and the entries that refer to it. The list opens around the entry found. Each reads the
 * writer's entries and those of the diaries shared with them, as the list does (ADR 0026).
 */
@Injectable()
export class EntryLookupService {
  constructor(
    @InjectRepository(Entry)
    private readonly entryRepository: Repository<Entry>,
    private readonly entrySearch: EntrySearchService,
    private readonly sharedDiaries: SharedDiaryAccessService,
  ) {}

  /**
   * The first entry (oldest day first, then the day's order) of a year or month among the journal filters,
   * which the journal opens the list around, and the years and months that hold any entry.
   */
  async getFirstEntry(
    userId: number,
    query: GetFirstEntryQueryDto,
  ): Promise<{
    found: boolean;
    entryId?: number;
    years: number[];
    months: string[];
  }> {
    const { year, month } = query;
    // Like the list: the writer's entries, and those of the diaries shared with them (ADR 0026)
    const shared = await this.sharedDiaries.sharedDiaryIds(userId);
    const everywhere = entryReadScope(userId, shared);
    const listed = entryReadScope(userId, shared, query.diaryId);

    const [yearsResult, monthsResult] = await Promise.all([
      this.entryRepository
        .createQueryBuilder('e')
        .select('DISTINCT EXTRACT(YEAR FROM e.date)', 'year')
        .where(everywhere.where, everywhere.parameters)
        .orderBy('year', 'DESC')
        .getRawMany(),
      this.entryRepository
        .createQueryBuilder('e')
        .select("DISTINCT TO_CHAR(e.date, 'YYYY-MM')", 'month')
        .where(everywhere.where, everywhere.parameters)
        .orderBy('month', 'DESC')
        .getRawMany(),
    ]);
    const years = yearsResult.map((result) => Number.parseInt(result.year, 10));
    const months = monthsResult.map((result) => result.month);

    if (!year) {
      return { found: false, years, months };
    }

    const firstEntryQb = addSameDayOrder(
      this.entryRepository
        .createQueryBuilder('e')
        .select('e.id')
        .where(listed.where, listed.parameters)
        .orderBy('e.date', 'ASC'),
      'e',
    ).limit(1);
    applyEntryListFilters(firstEntryQb, query, query.search ? await this.entrySearch.prepare(query.search) : null, userId);

    if (month) {
      applyEntryMonthFilter(firstEntryQb, `${year}-${String(month).padStart(2, '0')}`);
    } else {
      firstEntryQb.andWhere('EXTRACT(YEAR FROM e.date) = :year', { year });
    }

    const firstEntryId: number | undefined = (await firstEntryQb.getRawOne())?.e_id;
    return firstEntryId ? { found: true, entryId: firstEntryId, years, months } : { found: false, years, months };
  }

  /**
   * An entry by its id, or by its day and number: the writer's own, or with `author` another member's in a diary shared
   * with them (ADR 0026), whose entries are numbered apart; another writer's that the writer may not reach is not
   * found. `sharedDiaryIds` are the diaries shared with the writer, which say how it is answered (`entryResponderFor`).
   */
  async getEntryByDate(
    userId: number,
    query: GetEntryByDateQueryDto,
  ): Promise<{
    found: boolean;
    entry?: Entry;
    entryId?: number;
    error?: string;
    sharedDiaryIds?: number[];
  }> {
    const { date, index = 1, id, author } = query;
    if (!id && !date) {
      return { found: false, error: 'Date is required' };
    }

    const shared = await this.sharedDiaries.sharedDiaryIds(userId);
    const scope = entryReadScope(userId, shared);
    const qb = joinEntryDiaries(this.entryRepository.createQueryBuilder('e'))
      .leftJoin('e.user', 'au')
      .leftJoin('e.formerAuthor', 'fa')
      .addSelect(ENTRY_AUTHOR_COLUMNS)
      .where(scope.where, scope.parameters);
    if (id) {
      qb.andWhere('e.id = :id', { id });
    } else {
      // Each writer numbers their own entries: the date and number name the given writer's, else the reader's
      qb.andWhere('e.date = :date AND e.index = :index', { date, index });
      if (author) {
        qb.andWhere('au.username = :author', { author });
      } else {
        qb.andWhere('e.user_id = :userId');
      }
    }
    const entry = await qb.getOne();

    if (!entry) {
      return { found: false, error: 'Entry not found' };
    }

    return { found: true, entry, entryId: entry.id, sharedDiaryIds: shared };
  }

  /**
   * The entries that link to the given one: among the writer's own, and in a diary shared with them every member's
   * entry they may reach (ADR 0026). A link without a writer's name names its own writer's entry; one with
   * `@username` that writer's.
   */
  async getBacklinks(userId: number, entryId: number): Promise<EntryBacklinksResponseDto> {
    const targetEntry = await this.entryRepository
      .createQueryBuilder('e')
      .leftJoin('e.user', 'au')
      .addSelect(['au.id', 'au.username'])
      .where('e.id = :entryId', { entryId })
      .andWhere(await this.sharedDiaries.readableScope('e', ':userId'), { userId })
      .getOne();

    if (!targetEntry) {
      throw apiError(NotFoundException, 'ENTRY_NOT_FOUND');
    }
    assertEntryUnlocked(targetEntry);

    const target = {
      date: this.normalizeEntryDate(targetEntry.date),
      index: targetEntry.index || 1,
      authorUsername: targetEntry.user?.username ?? null,
    };
    const shared = await this.sharedDiaries.sharedDiaryIds(userId);
    const scope = entryReadScope(userId, shared);
    const candidates = this.entryRepository
      .createQueryBuilder('e')
      .leftJoinAndSelect('e.diary', 'd')
      .leftJoin('e.user', 'au')
      .leftJoin('e.formerAuthor', 'fa')
      .addSelect(ENTRY_AUTHOR_COLUMNS)
      .where(scope.where, scope.parameters)
      .andWhere('e.id != :entryId', { entryId })
      .andWhere('e.content ILIKE :targetDate', { targetDate: `%${target.date}%` })
      .orderBy('e.date', 'DESC');
    addSameDayOrder(candidates, 'e');
    hideLockedEntries(candidates, userId);

    return {
      backlinks: (await candidates.getMany())
        .filter((entry) =>
          entryContentReferencesTarget(entry.content, { ...target, sameAuthor: entry.userId === targetEntry.userId }),
        )
        .map((entry) => ({
          id: entry.id,
          date: entry.date,
          index: entry.index,
          title: entry.title ?? null,
          time_of_day: entry.timeOfDay ?? null,
          tags: entry.tags,
          content: entry.content,
          format: entry.format,
          visibility: entry.visibility,
          is_favorite: entry.isFavorite,
          is_archived: entry.isArchived,
          is_pinned: entry.isPinned,
          // Another writer's entry shown in a shared diary by its writer never names its home (ADR 0027)
          ...(throughLinkOnly(entry, userId, shared)
            ? {}
            : { diary_name: entry.diary?.name, diary_icon: entry.diary?.icon, diary_color: entry.diary?.color ?? undefined }),
          ...(entry.userId !== userId || (entry.diaryId !== null && shared.includes(entry.diaryId)) ? { author: entryAuthorOf(entry, userId) } : {}),
        })),
    };
  }

  private normalizeEntryDate(date: string | Date): string {
    if (date instanceof Date) {
      return date.toISOString().slice(0, 10);
    }

    const dateString = String(date);
    return dateString.includes('T') ? dateString.split('T')[0] : dateString;
  }
}
