import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { apiError } from '@/common/errors';
import { LifeYearOutlook } from '@/database/entities';
import {
  LIFE_OUTLOOK_FIRST_YEAR,
  LIFE_OUTLOOK_LAST_YEAR,
  LIFE_OUTLOOK_LIMIT,
  LifeOutlookListResponseDto,
  LifeOutlookResponseDto,
  LifeOutlookSetResponseDto,
  SetLifeOutlookDto,
} from './dto';
import { lockList } from './life-writes';

export const toLifeOutlookResponse = (outlook: LifeYearOutlook): LifeOutlookResponseDto => ({
  id: outlook.id,
  year: outlook.year,
  areaId: outlook.areaId,
  hope: outlook.hope,
  intention: outlook.intention,
  updatedAt: outlook.updatedAt,
});

/**
 * The writer's year outlooks (ADR 0029 › The year's outlook and intentions): for a year, and for one of their areas or
 * their life as a whole, the score they hope for and their intentions. The browser compares them with the scores it
 * works out; nothing here reads a value. A writer keeps `LIFE_OUTLOOK_LIMIT` at most.
 */
@Injectable()
export class LifeOutlooksService {
  constructor(
    @InjectRepository(LifeYearOutlook)
    private readonly outlookRepository: Repository<LifeYearOutlook>,
  ) {}

  async list(userId: number): Promise<LifeOutlookListResponseDto> {
    const outlooks = await this.outlookRepository
      .createQueryBuilder('o')
      .where('o.user_id = :userId', { userId })
      .orderBy('o.year', 'ASC')
      .addOrderBy('o.area_id', 'ASC', 'NULLS FIRST')
      .getMany();
    return { outlooks: outlooks.map(toLifeOutlookResponse), limit: LIFE_OUTLOOK_LIMIT };
  }

  /**
   * Writes a year's outlook for an area of the writer's (`404 LIFE_AREA_NOT_FOUND`) or their life as a whole, replacing
   * what it held; with neither a hope nor an intention it is taken away. The year is one a metric's period can be in
   * (`400 LIFE_PERIOD_INVALID`).
   */
  async set(userId: number, year: number, dto: SetLifeOutlookDto): Promise<LifeOutlookSetResponseDto> {
    if (year < LIFE_OUTLOOK_FIRST_YEAR || year > LIFE_OUTLOOK_LAST_YEAR) {
      throw apiError(BadRequestException, 'LIFE_PERIOD_INVALID', `A year from ${LIFE_OUTLOOK_FIRST_YEAR} to ${LIFE_OUTLOOK_LAST_YEAR}`);
    }
    const areaId = dto.areaId ?? null;
    const hope = dto.hope ?? null;
    const intention = dto.intention ?? null;
    if (areaId !== null) {
      const areas = (await this.outlookRepository.query('SELECT id FROM life_areas WHERE id = $1 AND user_id = $2', [areaId, userId])) as unknown[];
      if (areas.length === 0) throw apiError(NotFoundException, 'LIFE_AREA_NOT_FOUND');
    }
    const saved = await this.outlookRepository.manager.transaction(async (manager) => {
      await lockList(manager, 'life_year_outlooks', userId);
      const repository = manager.getRepository(LifeYearOutlook);
      const existing = await repository.findOne({ where: { userId, year, areaId: areaId ?? IsNull() } });
      if (hope === null && intention === null) {
        if (existing) await repository.delete({ id: existing.id });
        return null;
      }
      if (existing) {
        await repository.update({ id: existing.id }, { hope, intention });
        return repository.findOneByOrFail({ id: existing.id });
      }
      if (await repository.count({ where: { userId } }) >= LIFE_OUTLOOK_LIMIT) {
        throw apiError(BadRequestException, 'LIFE_OUTLOOK_LIMIT_REACHED', `Year outlook limit reached (${LIFE_OUTLOOK_LIMIT})`);
      }
      return repository.save(repository.create({ userId, year, areaId, hope, intention }));
    });
    return { outlook: saved ? toLifeOutlookResponse(saved) : null };
  }
}
