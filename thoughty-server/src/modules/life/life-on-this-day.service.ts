import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { LifeLogItem } from '@/database/entities';
import type { LifeOnThisDayResponseDto } from './dto';
import { LIFE_ON_THIS_DAY_ITEMS, LIFE_ON_THIS_DAY_SQL, toLifeOnThisDay, type LifeOnThisDayRow } from './life-on-this-day';

/** What the writer's logs held on this month and day in earlier years (ADR 0029 › Links to the rest of Thoughty). */
@Injectable()
export class LifeOnThisDayService {
  constructor(
    @InjectRepository(LifeLogItem)
    private readonly itemRepository: Repository<LifeLogItem>,
  ) {}

  async items(userId: number, today: string): Promise<LifeOnThisDayResponseDto> {
    const rows = (await this.itemRepository.query(LIFE_ON_THIS_DAY_SQL, [userId, today, Number(today.slice(0, 4)), LIFE_ON_THIS_DAY_ITEMS])) as LifeOnThisDayRow[];
    return { items: toLifeOnThisDay(rows) };
  }
}
