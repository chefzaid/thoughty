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
  toLifeOnThisDay,
  toLifeOnThisDayValues,
  type LifeOnThisDayRow,
  type LifeOnThisDayValueRow,
} from './life-on-this-day';

/** What the writer's logs and daily metrics held on this month and day in earlier years (ADR 0029 › Links to the rest of Thoughty). */
@Injectable()
export class LifeOnThisDayService {
  constructor(
    @InjectRepository(LifeLogItem)
    private readonly itemRepository: Repository<LifeLogItem>,
  ) {}

  async items(userId: number, today: string): Promise<LifeOnThisDayResponseDto> {
    const rows = (await this.itemRepository.query(LIFE_ON_THIS_DAY_SQL, [userId, today, Number(today.slice(0, 4)), LIFE_ON_THIS_DAY_ITEMS])) as LifeOnThisDayRow[];
    const values = (await this.itemRepository.query(LIFE_ON_THIS_DAY_VALUES_SQL, [userId, today, LIFE_ON_THIS_DAY_YEARS, LIFE_ON_THIS_DAY_VALUES])) as LifeOnThisDayValueRow[];
    return { items: toLifeOnThisDay(rows), values: toLifeOnThisDayValues(values) };
  }
}
