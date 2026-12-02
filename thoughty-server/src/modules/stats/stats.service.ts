import { entryInDiarySql } from '@/common/entry-diaries';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, type SelectQueryBuilder } from 'typeorm';
import { Entry } from '@/database/entities';
import { StatsResponseDto } from './dto';
import { StatsJournalAnalysisService } from './stats-journal-analysis.service';
import { StatsCorrelationService } from './stats-correlation.service';
import { StatsMoodService } from './stats-mood.service';
import { StatsGoalService } from './stats-goal.service';
import { StatsWritingTimesService } from './stats-writing-times.service';
import { StatsRecordsService } from './stats-records.service';
import { StatsTopWordsService } from './stats-top-words.service';
import { ENTRY_WORDS_SQL, statsScope } from './stats-sql';
import { StatsWritersService } from './stats-writers.service';
import { SharedDiaryAccessService } from '@/modules/shared-diaries/shared-diary-access.service';
import { writersDayOr } from '@/common/utils/writers-day.util';
import { readableEntrySql } from '@/common/content-lock';
import { aiReadableEntrySql } from '@/common/diary-ai';

const WORDS_PER_MINUTE = 200;

@Injectable()
export class StatsService {
  constructor(
    @InjectRepository(Entry)
    private readonly entryRepository: Repository<Entry>,
    private readonly statsJournalAnalysisService: StatsJournalAnalysisService,
    private readonly statsCorrelationService: StatsCorrelationService,
    private readonly statsMoodService: StatsMoodService,
    private readonly statsGoalService: StatsGoalService,
    private readonly statsWritingTimesService: StatsWritingTimesService,
    private readonly statsRecordsService: StatsRecordsService,
    private readonly statsTopWordsService: StatsTopWordsService,
    private readonly statsWritersService: StatsWritersService,
    private readonly sharedDiaries: SharedDiaryAccessService,
  ) {}

  /**
   * `today` is the writer's own day, which writing goals and the month of the words used most are measured
   * up to; the UTC day without it.
   * `timeZone` is the writer's, which the writing times and the records' times are read in; UTC without it.
   * A shared diary picked (`diaryId`) counts every member's entries the writer may reach there, with each writer's
   * share (`writers`); the writer's goals, personal records and the AI analyses read their own entries (ADR 0026,
   * slice 4).
   */
  async getStats(userId: number, diaryId?: number, today?: string, timeZone?: string): Promise<StatsResponseDto> {
    const writersDay = writersDayOr(today);
    // The shared diary picked, whose every member's entries count; none for the writer's own or all diaries
    const shared = diaryId ? (await this.sharedDiaries.readScope(userId, diaryId)).sharedDiaryIds : [];
    // Build base query builder
    const createQb = (scoped: readonly number[] = shared) => {
      const qb = this.entryRepository
        .createQueryBuilder('e')
        .where(...statsScope('e', userId, scoped))
        .andWhere(readableEntrySql(userId));

      if (diaryId) {
        qb.andWhere(entryInDiarySql('e', ':diaryId'), { diaryId });
      }

      return qb;
    };

    const [
      totalThoughts,
      perYearResult,
      perMonthResult,
      perDayResult,
      perTagResult,
      tagsPerYearResult,
      tagsPerMonthResult,
      wordCountResult,
      correlations,
      moods,
      goals,
      writingTimes,
      topWords,
    ] = await Promise.all([
      createQb().getCount(),
      createQb()
        .select('EXTRACT(YEAR FROM e.date)', 'year')
        .addSelect('COUNT(*)', 'count')
        .groupBy('EXTRACT(YEAR FROM e.date)')
        .orderBy('year', 'DESC')
        .getRawMany(),
      createQb()
        .select("TO_CHAR(e.date, 'YYYY-MM')", 'month')
        .addSelect('COUNT(*)', 'count')
        .groupBy("TO_CHAR(e.date, 'YYYY-MM')")
        .orderBy('month', 'DESC')
        .getRawMany(),
      // Entries and words per day; a sealed time capsule keeps no text here, and its words stay out
      createQb()
        .select("TO_CHAR(e.date, 'YYYY-MM-DD')", 'day')
        .addSelect('COUNT(*)', 'count')
        .addSelect(`COALESCE(SUM(${ENTRY_WORDS_SQL}) FILTER (WHERE e.sealed_until IS NULL), 0)`, 'words')
        .groupBy("TO_CHAR(e.date, 'YYYY-MM-DD')")
        .orderBy('day', 'DESC')
        .getRawMany(),
      createQb()
        .select('UNNEST(e.tags)', 'tag')
        .addSelect('COUNT(*)', 'count')
        .groupBy('tag')
        .orderBy('count', 'DESC')
        .getRawMany(),
      createQb()
        .select('EXTRACT(YEAR FROM e.date)', 'year')
        .addSelect('UNNEST(e.tags)', 'tag')
        .addSelect('COUNT(*)', 'count')
        .groupBy('EXTRACT(YEAR FROM e.date)')
        .addGroupBy('tag')
        .orderBy('year', 'DESC')
        .addOrderBy('count', 'DESC')
        .getRawMany(),
      createQb()
        .select("TO_CHAR(e.date, 'YYYY-MM')", 'month')
        .addSelect('UNNEST(e.tags)', 'tag')
        .addSelect('COUNT(*)', 'count')
        .groupBy("TO_CHAR(e.date, 'YYYY-MM')")
        .addGroupBy('tag')
        .orderBy('month', 'DESC')
        .addOrderBy('count', 'DESC')
        .getRawMany(),
      createQb()
        .select(`COALESCE(SUM(${ENTRY_WORDS_SQL}), 0)`, 'totalWords')
        .getRawOne(),
      this.statsCorrelationService.analyze(userId, diaryId, shared),
      this.statsMoodService.analyze(userId, diaryId, shared),
      this.statsGoalService.analyze(userId, diaryId, writersDay),
      this.statsWritingTimesService.analyze(userId, diaryId, timeZone, shared),
      this.statsTopWordsService.analyze(userId, diaryId, writersDay, shared),
    ]);

    const thoughtsPerYear: Record<string, number> = {};
    for (const row of perYearResult) {
      thoughtsPerYear[row.year] = Number.parseInt(row.count, 10);
    }

    const thoughtsPerMonth: Record<string, number> = {};
    for (const row of perMonthResult) {
      thoughtsPerMonth[row.month] = Number.parseInt(row.count, 10);
    }

    const thoughtsPerDay: Record<string, number> = {};
    const wordsPerDay: Record<string, number> = {};
    for (const row of perDayResult) {
      thoughtsPerDay[row.day] = Number.parseInt(row.count, 10);
      wordsPerDay[row.day] = Number.parseInt(String(row.words ?? '0'), 10);
    }

    const thoughtsPerTag: Record<string, number> = {};
    for (const row of perTagResult) {
      thoughtsPerTag[row.tag] = Number.parseInt(row.count, 10);
    }

    const tagsPerYear: Record<string, Record<string, number>> = {};
    for (const row of tagsPerYearResult) {
      const year = row.year;
      if (!tagsPerYear[year]) {
        tagsPerYear[year] = {};
      }
      tagsPerYear[year][row.tag] = Number.parseInt(row.count, 10);
    }

    const tagsPerMonth: Record<string, Record<string, number>> = {};
    for (const row of tagsPerMonthResult) {
      const month = row.month;
      if (!tagsPerMonth[month]) {
        tagsPerMonth[month] = {};
      }
      tagsPerMonth[month][row.tag] = Number.parseInt(row.count, 10);
    }

    // Unique tags count - use subquery to avoid aggregate function with set-returning function
    const uniqueTagsCount = Object.keys(thoughtsPerTag).length;
    const totalWords = Number.parseInt(String(wordCountResult?.totalWords ?? '0'), 10);
    const averageWordsPerEntry = totalThoughts > 0 ? Math.round(totalWords / totalThoughts) : 0;
    const averageReadingTimeMinutes =
      averageWordsPerEntry > 0
        ? Math.max(1, Math.ceil(averageWordsPerEntry / WORDS_PER_MINUTE))
        : 0;
    // The AI reads the writer's own entries only, also in a shared diary (ADR 0026)
    const analyzeRecentEntries = async () => {
      const recentEntries =
        totalThoughts > 0
          ? await createQb([])
              .andWhere(aiReadableEntrySql())
              .select(['e.id', 'e.content', 'e.date', 'e.tags'])
              .orderBy('e.date', 'DESC')
              .addOrderBy('e.id', 'DESC')
              .take(40)
              .getMany()
          : [];
      return this.statsJournalAnalysisService.analyze(userId, recentEntries);
    };
    const [journalAnalysis, records, writers] = await Promise.all([
      analyzeRecentEntries(),
      // The writer's personal records, like their streaks and goals, are of their own entries, also in a shared diary
      shared.length > 0
        ? this.ownEntriesPerDay(createQb([])).then((perDay) => this.statsRecordsService.analyze(userId, diaryId, perDay, timeZone))
        : this.statsRecordsService.analyze(userId, diaryId, thoughtsPerDay, timeZone),
      diaryId && shared.length > 0 ? this.statsWritersService.analyze(userId, diaryId, shared) : undefined,
    ]);

    return {
      totalThoughts,
      averageWordsPerEntry,
      averageReadingTimeMinutes,
      uniqueTagsCount,
      thoughtsPerYear,
      thoughtsPerMonth,
      thoughtsPerDay,
      wordsPerDay,
      thoughtsPerTag,
      tagsPerYear,
      tagsPerMonth,
      toneMoodAnalysis: journalAnalysis?.toneMoodAnalysis ?? null,
      subjectAnalysis: journalAnalysis?.subjectAnalysis ?? null,
      correlations,
      moods,
      goals,
      writingTimes,
      records,
      topWords,
      ...(writers ? { writers } : {}),
    };
  }

  /** Entries per `YYYY-MM-DD` day of the entries `qb` reads. */
  private async ownEntriesPerDay(qb: SelectQueryBuilder<Entry>): Promise<Record<string, number>> {
    const rows = await qb
      .select("TO_CHAR(e.date, 'YYYY-MM-DD')", 'day')
      .addSelect('COUNT(*)', 'count')
      .groupBy("TO_CHAR(e.date, 'YYYY-MM-DD')")
      .getRawMany<{ day: string; count: string }>();
    return Object.fromEntries(rows.map((row) => [row.day, Number.parseInt(row.count, 10)]));
  }
}
