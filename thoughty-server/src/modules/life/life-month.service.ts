import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { LifeLogItem } from '@/database/entities';
import { LIFE_MONTH_LOGS, LIFE_MONTH_SQL, LIFE_MONTH_TITLES, type LifeMonthLog } from './life-month';

/** What the writer's logs held in a month (ADR 0029 › Links to the rest of Thoughty), for the monthly recap. */
@Injectable()
export class LifeMonthService {
  constructor(
    @InjectRepository(LifeLogItem)
    private readonly itemRepository: Repository<LifeLogItem>,
  ) {}

  /** Each log's items done or under way in the month (`year`, `month` from 1), the logs with the most first. */
  async logs(userId: number, year: number, month: number): Promise<LifeMonthLog[]> {
    const first = `${year}-${String(month).padStart(2, '0')}-01`;
    const last = new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10);
    const rows = (await this.itemRepository.query(LIFE_MONTH_SQL, [userId, first, last, LIFE_MONTH_LOGS, LIFE_MONTH_TITLES])) as LifeMonthLog[];
    return rows.map((row) => ({ ...row, count: Number(row.count) }));
  }
}
