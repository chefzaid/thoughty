import { entryInDiarySql } from '@/common/entry-diaries';
import { Injectable, NotFoundException } from '@nestjs/common';
import { apiError } from '@/common/errors';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Entry, EntryRevision } from '@/database/entities';
import {
  GetHighlightsQueryDto,
  EntryHighlightsResponseDto,
  EntryResponseDto,
  TagUsageListResponseDto,
} from './dto';
import { toEntryResponse } from './entry-response.mapper';
import { assertEntryUnlocked, hideLockedEntries, hideLockedEntriesSql } from '@/common/content-lock';
import { sharedListScopeSql } from '@/common/shared-diaries';
import { dayParts, writersDayOr } from '@/common/utils';
import { ENTRY_WORDS_SQL } from '@/modules/stats/stats-sql';
import { TimeCapsuleService } from '@/modules/time-capsules/time-capsules.service';
import { RereadReminderService } from '@/modules/reread-reminders/reread-reminders.service';
import { PersonDatesService } from '@/modules/people/person-dates.service';
import { SharedDiaryAccessService, type EntryReadScope } from '@/modules/shared-diaries/shared-diary-access.service';
import { entryResponderFor, joinEntryAuthors } from './entry-author';

/** Entries "On this day" shows at most. */
export const ON_THIS_DAY_LIMIT = 10;

export interface OnThisDayQuery {
  year: number;
  /** 1 to 12. */
  month: number;
  day: number;
  diaryId?: number | null;
  limit?: number;
}

export interface OnThisDayEntry {
  entry: Entry;
  yearsAgo: number;
}

export interface MonthMemoryQuery {
  /** The year whose month is being looked back on; only earlier years count. */
  year: number;
  /** 1 to 12. */
  month: number;
  diaryId?: number | null;
}

/**
 * Reading the journal: the days with entries, tag usage, the day's highlights and an entry's revisions.
 * The entry list is `EntryListService`; finding a single entry is `EntryLookupService`.
 */
@Injectable()
export class EntriesQueryService {
  constructor(
    @InjectRepository(Entry)
    private readonly entryRepository: Repository<Entry>,
    @InjectRepository(EntryRevision)
    private readonly revisionRepository: Repository<EntryRevision>,
    private readonly timeCapsules: TimeCapsuleService,
    private readonly rereadReminders: RereadReminderService,
    private readonly personDates: PersonDatesService,
    private readonly sharedDiaries: SharedDiaryAccessService,
  ) {}

  /**
   * The tags the tag manager lists: each with how many of the writer's own entries use it (`count`, which a rename or a
   * delete changes) and how many of the other members' entries of the diaries shared with them do (`sharedCount`, left
   * alone by both, ADR 0026), never counting an entry the writer may not reach; and how many of the writer's Life
   * tracking log items carry it (`lifeItemCount`, which a rename or a delete changes too), a tag only items carry
   * included.
   */
  async getTagUsage(userId: number): Promise<TagUsageListResponseDto> {
    const { sharedDiaryIds } = await this.sharedDiaries.readScope(userId);
    const scope = sharedDiaryIds.length > 0 ? sharedListScopeSql('e', '$1', '$2') : 'e.user_id = $1';
    const rows: Array<{ tag: string; count: number | string; shared_count: number | string; item_count?: number | string }> = await this.entryRepository.query(
      `WITH entry_tags AS (
         SELECT t.tag AS tag,
                COUNT(*) FILTER (WHERE e.user_id = $1)::int AS count,
                COUNT(*) FILTER (WHERE e.user_id <> $1)::int AS shared_count
           FROM entries e
           CROSS JOIN LATERAL UNNEST(e.tags) AS t(tag)
          WHERE ${scope} AND e.deleted_at IS NULL${hideLockedEntriesSql(userId)}
          GROUP BY t.tag
       ), item_tags AS (
         SELECT t.tag AS tag, COUNT(*)::int AS item_count
           FROM life_log_items i
           JOIN life_logs l ON l.id = i.log_id
           JOIN life_areas a ON a.id = l.area_id AND a.user_id = $1
           CROSS JOIN LATERAL UNNEST(i.tags) AS t(tag)
          GROUP BY t.tag
       )
       SELECT COALESCE(e.tag, i.tag) AS tag, COALESCE(e.count, 0) AS count, COALESCE(e.shared_count, 0) AS shared_count,
              COALESCE(i.item_count, 0) AS item_count
         FROM entry_tags e
         FULL JOIN item_tags i ON i.tag = e.tag
        ORDER BY 1`,
      sharedDiaryIds.length > 0 ? [userId, sharedDiaryIds] : [userId],
    );

    return {
      tags: rows.map(({ tag, count, shared_count, item_count }) => ({ tag, count: Number(count), sharedCount: Number(shared_count), lifeItemCount: Number(item_count ?? 0) })),
    };
  }

  /** The days that hold an entry the journal lists: the writer's, and those of the diaries shared with them. */
  async getDates(userId: number): Promise<{ dates: string[] }> {
    const scope = await this.sharedDiaries.readScope(userId);
    const result = await this.entryRepository
      .createQueryBuilder('e')
      .select("DISTINCT TO_CHAR(e.date, 'YYYY-MM-DD')", 'date')
      .where(scope.where, scope.parameters)
      .orderBy('date', 'DESC')
      .getRawMany();

    return { dates: result.map((row) => row.date) };
  }

  /**
   * Highlights on the writer's own day (`query.today`, else the UTC day): a random entry, On This Day,
   * the time capsules opened in the last week, the reread reminders due, the birthdays and anniversaries and
   * the people due a reach-out. The random entry and On This Day read the diaries shared with the writer too, each
   * entry of one saying who wrote it (ADR 0026, slice 3); the capsules, reminders and people stay the writer's own.
   */
  async getHighlights(userId: number, query: GetHighlightsQueryDto, now = new Date()): Promise<EntryHighlightsResponseDto> {
    const { diaryId } = query;
    const today = writersDayOr(query.today, now);
    const { year, month, day } = dayParts(today);
    const scope = await this.sharedDiaries.readScope(userId, diaryId);
    const respond = entryResponderFor(userId, scope.sharedDiaryIds);

    const randomQb = joinEntryAuthors(
      this.entryRepository.createQueryBuilder('e').leftJoinAndSelect('e.diary', 'd').where(scope.where, scope.parameters),
    )
      .andWhere('e.sealed_until IS NULL')
      .orderBy('RANDOM()')
      .limit(1);

    if (diaryId) {
      randomQb.andWhere(entryInDiarySql('e', ':diaryId'), { diaryId });
    }
    hideLockedEntries(randomQb, userId);

    const [randomEntry, onThisDayEntries, openedCapsules, dueReminders, peopleOfTheDay, reachOuts] = await Promise.all([
      randomQb.getOne(),
      this.findOnThisDay(userId, { year, month, day, diaryId }, scope),
      this.timeCapsules.findRecentlyOpened(userId, diaryId, now),
      this.rereadReminders.findDue(userId, diaryId, today),
      this.personDates.findOn(userId, today),
      this.personDates.findReachOutsDue(userId, today),
    ]);

    const onThisDay: Record<number, EntryResponseDto[]> = {};
    for (const { entry, yearsAgo } of onThisDayEntries) {
      onThisDay[yearsAgo] ??= [];
      onThisDay[yearsAgo].push(respond(entry));
    }

    return {
      randomEntry: randomEntry ? respond(randomEntry) : null,
      onThisDay,
      currentDate: { month: today.slice(5, 7), day: today.slice(8, 10), year },
      openedCapsules: openedCapsules.map((capsule) => ({
        entry: toEntryResponse(capsule.entry),
        sealed_at: capsule.createdAt,
        opened_at: capsule.openedAt!,
        opened_early: capsule.openedAt! < capsule.openAt,
      })),
      rereadReminders: dueReminders.map(toEntryResponse),
      personDates: peopleOfTheDay.map(({ latestEntry, ...person }) => ({
        ...person,
        latestEntry: latestEntry ? toEntryResponse(latestEntry) : null,
      })),
      reachOuts,
    };
  }

  /**
   * "On this day": the writer's entries from earlier years dated on this month and day, newest first,
   * in one diary or all of them. Entries in the recycle bin and sealed time capsules never count, nor
   * do locked ones unless the request is unlocked (never in the email, which runs without one).
   * Highlights and the "On this day" email both read it: Highlights with `scope`, the read scope of the diaries shared
   * with the writer (the entries then come with their writers), the email without, so it holds the writer's own only.
   */
  async findOnThisDay(userId: number, on: OnThisDayQuery, scope?: EntryReadScope): Promise<OnThisDayEntry[]> {
    const mmdd = `${String(on.month).padStart(2, '0')}-${String(on.day).padStart(2, '0')}`;
    const read = this.entryRepository.createQueryBuilder('e').leftJoinAndSelect('e.diary', 'd');
    const qb = (scope ? joinEntryAuthors(read).where(scope.where, scope.parameters) : read.where('e.user_id = :userId', { userId }))
      .addSelect('EXTRACT(YEAR FROM e.date)', 'entry_year')
      .andWhere("TO_CHAR(e.date, 'MM-DD') = :mmdd", { mmdd })
      .andWhere('EXTRACT(YEAR FROM e.date) < :currentYear', { currentYear: on.year })
      .andWhere('e.sealed_until IS NULL')
      .orderBy('e.date', 'DESC')
      .limit(on.limit ?? ON_THIS_DAY_LIMIT);

    if (on.diaryId) {
      qb.andWhere(entryInDiarySql('e', ':diaryId'), { diaryId: on.diaryId });
    }
    hideLockedEntries(qb, userId);

    const { entities, raw } = await qb.getRawAndEntities();
    return entities.map((entry, index) => ({
      entry,
      yearsAgo: on.year - Number.parseInt(raw[index].entry_year, 10),
    }));
  }

  /**
   * One memory from this calendar month in an earlier year, picked the same way every time: a favorite
   * first, then the entry with the most words, then the oldest. Archived and empty entries, sealed time
   * capsules, locked entries (the email runs without an unlock) and the recycle bin are left out. The
   * monthly recap email reads it.
   */
  async findMonthMemory(userId: number, on: MonthMemoryQuery): Promise<OnThisDayEntry | null> {
    const qb = this.entryRepository
      .createQueryBuilder('e')
      .addSelect('EXTRACT(YEAR FROM e.date)', 'entry_year')
      .addSelect(ENTRY_WORDS_SQL, 'entry_words')
      .where('e.user_id = :userId', { userId })
      .andWhere('EXTRACT(MONTH FROM e.date) = :month', { month: on.month })
      .andWhere('EXTRACT(YEAR FROM e.date) < :year', { year: on.year })
      .andWhere('e.is_archived = FALSE')
      .andWhere('e.sealed_until IS NULL')
      .andWhere("BTRIM(e.content) <> ''")
      .orderBy('e.is_favorite', 'DESC')
      .addOrderBy('entry_words', 'DESC')
      .addOrderBy('e.date', 'ASC')
      .addOrderBy('e.id', 'ASC')
      .limit(1);
    if (on.diaryId) {
      qb.andWhere(entryInDiarySql('e', ':diaryId'), { diaryId: on.diaryId });
    }
    hideLockedEntries(qb, userId);

    const { entities, raw } = await qb.getRawAndEntities<{ entry_year: string }>();
    return entities[0] ? { entry: entities[0], yearsAgo: on.year - Number.parseInt(raw[0].entry_year, 10) } : null;
  }

  /** The entry's earlier versions, newest first, with who replaced each; for any member of its shared diary too. */
  async getRevisions(userId: number, entryId: number): Promise<EntryRevision[]> {
    const entry =
      (await this.entryRepository.findOne({ where: { id: entryId, userId } })) ??
      (await this.sharedDiaries.findMemberEntry(userId, entryId));

    if (!entry) {
      throw apiError(NotFoundException, 'ENTRY_NOT_FOUND');
    }
    assertEntryUnlocked(entry);
    // A sealed time capsule shows no history until it opens
    if (entry.sealedUntil) {
      return [];
    }

    return this.revisionRepository
      .createQueryBuilder('r')
      .leftJoin('r.editor', 'editor')
      .addSelect(['editor.id', 'editor.username', 'editor.avatarUrl', 'editor.deletedAt'])
      .where('r.entry_id = :entryId', { entryId })
      .andWhere('r.user_id = :authorId', { authorId: entry.userId })
      .orderBy('r.created_at', 'DESC')
      .addOrderBy('r.id', 'DESC')
      .getMany();
  }
}
