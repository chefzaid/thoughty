import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { LifeLogItem } from '@/database/entities';
import type { LifeOnThisDayResponseDto } from './dto';
import {
  LIFE_ON_THIS_DAY_ITEMS,
  LIFE_ON_THIS_DAY_SQL,
  LIFE_ON_THIS_DAY_VALUES,
  LIFE_ON_THIS_DAY_VALUES_SQL,
  LIFE_ON_THIS_DAY_YEARS,
  LIFE_UPCOMING_DAYS,
  LIFE_UPCOMING_ITEMS,
  LIFE_UPCOMING_ITEMS_SQL,
  toLifeOnThisDay,
  toLifeOnThisDayValues,
  toLifeUpcoming,
  type LifeOnThisDayRow,
  type LifeOnThisDayValueRow,
  type LifeUpcomingItemRow,
} from './life-on-this-day';

/** What the writer's logs and daily metrics held on this month and day in earlier years, plus upcoming planned reminders. */
@Injectable()
export class LifeOnThisDayService {
  constructor(
    @InjectRepository(LifeLogItem)
    private readonly itemRepository: Repository<LifeLogItem>,
  ) {}

  async items(userId: number, today: string): Promise<LifeOnThisDayResponseDto> {
    const rows = (await this.itemRepository.query(LIFE_ON_THIS_DAY_SQL, [userId, today, Number(today.slice(0, 4)), LIFE_ON_THIS_DAY_ITEMS])) as LifeOnThisDayRow[];
    const values = (await this.itemRepository.query(LIFE_ON_THIS_DAY_VALUES_SQL, [userId, today, LIFE_ON_THIS_DAY_YEARS, LIFE_ON_THIS_DAY_VALUES])) as LifeOnThisDayValueRow[];
    const upcoming = (await this.itemRepository.query(LIFE_UPCOMING_ITEMS_SQL, [userId, today, LIFE_UPCOMING_DAYS, LIFE_UPCOMING_ITEMS])) as LifeUpcomingItemRow[];
    return { items: toLifeOnThisDay(rows), values: toLifeOnThisDayValues(values), upcoming: toLifeUpcoming(upcoming) };
  }
}
