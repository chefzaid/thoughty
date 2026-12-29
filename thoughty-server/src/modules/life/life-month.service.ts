import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { LifeLogItem } from '@/database/entities';
import {
  computeLifeMonthScores,
  LIFE_MONTH_LOGS,
  LIFE_MONTH_SCORE_VALUES_SQL,
  LIFE_MONTH_SQL,
  LIFE_MONTH_TITLES,
  type LifeMonthLog,
  type LifeMonthScoreRow,
  type LifeMonthScores,
} from './life-month';

const monthBounds = (year: number, month: number): [string, string] => [
  `${year}-${String(month).padStart(2, '0')}-01`,
  new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10),
];

/** What the writer's Life tracking held in a month (ADR 0029 › Links to the rest of Thoughty), for the monthly recap. */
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
    return computeLifeMonthScores(rows.map((row) => ({
      ...row,
      areaPosition: Number(row.areaPosition),
      areaWeight: Number(row.areaWeight),
      metricWeight: Number(row.metricWeight),
      minValue: Number(row.minValue),
      maxValue: Number(row.maxValue),
      value: Number(row.value),
    })));
  }
}
