import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { LifeLogItem } from '@/database/entities';
import {
  computeLifeMonthScores,
  LIFE_AI_LOGS_SQL,
  LIFE_AI_SCORE_VALUES_SQL,
  LIFE_MONTH_LOGS,
  LIFE_MONTH_SCORE_VALUES_SQL,
  LIFE_MONTH_SQL,
  LIFE_MONTH_TITLES,
  type LifeAiContext,
  type LifeMonthLog,
  type LifeMonthScoreRow,
  type LifeMonthScores,
} from './life-month';

const monthBounds = (year: number, month: number): [string, string] => [
  `${year}-${String(month).padStart(2, '0')}-01`,
  new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10),
];

const toScoreRow = (row: LifeMonthScoreRow): LifeMonthScoreRow => ({
  ...row,
  areaPosition: Number(row.areaPosition),
  areaWeight: Number(row.areaWeight),
  metricWeight: Number(row.metricWeight),
  minValue: Number(row.minValue),
  maxValue: Number(row.maxValue),
  value: Number(row.value),
});

export interface LifeAiContextOptions {
  /** Narrow to unlinked areas and areas linked to this diary (for a single-diary weekly reflection). */
  scopeDiaryId?: number | null;
  /** Diary whose `ask` AI mode was consented to on this request (for a single-entry summary). */
  consentedDiaryId?: number | null;
  /** Entry ID whose directly linked log items should also be included (for a single-entry summary). */
  entryId?: number | null;
}

/** What the writer's Life tracking held in a month or week (ADR 0029 › Links to the rest of Thoughty), for recaps and opted-in AI context. */
@Injectable()
export class LifeMonthService {
  constructor(
    @InjectRepository(LifeLogItem)
    private readonly itemRepository: Repository<LifeLogItem>,
  ) {}

  /** Each non-sensitive log's items done or under way in the month (`year`, `month` from 1), the logs with the most first. */
  async logs(userId: number, year: number, month: number): Promise<LifeMonthLog[]> {
    const [first, last] = monthBounds(year, month);
    const rows = (await this.itemRepository.query(LIFE_MONTH_SQL, [userId, first, last, LIFE_MONTH_LOGS, LIFE_MONTH_TITLES])) as LifeMonthLog[];
    return rows.map((row) => ({ ...row, count: Number(row.count) }));
  }

  /** The month's weighted life score and each non-sensitive area's 0–10 score, highest first. */
  async scores(userId: number, year: number, month: number): Promise<LifeMonthScores> {
    const [first, last] = monthBounds(year, month);
    const rows = (await this.itemRepository.query(LIFE_MONTH_SCORE_VALUES_SQL, [userId, first, last])) as LifeMonthScoreRow[];
    return computeLifeMonthScores(rows.map(toScoreRow));
  }

  /**
   * Non-sensitive area scores and log highlights across `range.from..range.to`, leaving out areas linked to diaries
   * whose AI mode does not permit this request (`off`, `local`, or unconsented `ask`). Returns null when empty.
   */
  async contextForAi(
    userId: number,
    range: { from: string; to: string },
    options: LifeAiContextOptions = {},
  ): Promise<LifeAiContext | null> {
    const scopeDiaryId = options.scopeDiaryId ?? null;
    const consentedDiaryId = options.consentedDiaryId ?? null;
    const entryId = options.entryId ?? null;
    const [scoreRows, logRows] = await Promise.all([
      this.itemRepository.query(LIFE_AI_SCORE_VALUES_SQL, [userId, range.from, range.to, scopeDiaryId, consentedDiaryId]) as Promise<LifeMonthScoreRow[]>,
      this.itemRepository.query(LIFE_AI_LOGS_SQL, [
        userId,
        range.from,
        range.to,
        LIFE_MONTH_LOGS,
        LIFE_MONTH_TITLES,
        scopeDiaryId,
        consentedDiaryId,
        entryId,
      ]) as Promise<LifeMonthLog[]>,
    ]);
    const scores = computeLifeMonthScores(scoreRows.map(toScoreRow));
    const logs = logRows.map((row) => ({ ...row, count: Number(row.count) }));
    return scores.areas.length > 0 || logs.length > 0 ? { scores, logs } : null;
  }
}
