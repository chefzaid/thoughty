import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { apiError } from '@/common/errors';
import { LifeCheckInReflection } from '@/database/entities';
import { CreateLifeCheckInReflectionDto, LIFE_REFLECTION_LIMIT, LifeCheckInReflectionResponseDto } from './dto';
import { lockList } from './life-writes';

/** A reflection with its entry's day and title, the title left out while the entry is a sealed time capsule. */
const REFLECTIONS_SQL = `
  SELECT r.id, to_char(r.day, 'YYYY-MM-DD') AS day, r.entry_id AS "entryId", to_char(e.date, 'YYYY-MM-DD') AS "entryDate",
         CASE WHEN e.sealed_until IS NULL THEN e.title END AS "entryTitle"
    FROM life_check_in_reflections r
    JOIN entries e ON e.id = r.entry_id
   WHERE r.user_id = $1 AND e.deleted_at IS NULL`;

/**
 * The reflection entries written at the end of a check-in (ADR 0029 › Counters, item links and reflections): an entry,
 * written by the web from the **Life check-in** template, kept with the writer's day of the check-in. The entry stays the
 * place for the words, with its diary's privacy and lock; the row goes with the entry or the account.
 */
@Injectable()
export class LifeCheckInReflectionsService {
  constructor(
    @InjectRepository(LifeCheckInReflection)
    private readonly reflectionRepository: Repository<LifeCheckInReflection>,
  ) {}

  /** The reflections of the writer's day `day`, the first written first; entries in the recycle bin are left out. */
  async ofDay(userId: number, day: string): Promise<LifeCheckInReflectionResponseDto[]> {
    return (await this.reflectionRepository.query(`${REFLECTIONS_SQL} AND r.day = $2::date ORDER BY r.id`, [userId, day])) as LifeCheckInReflectionResponseDto[];
  }

  /**
   * Keeps one of the writer's entries as a reflection of the check-in of `day`. An entry is one day's reflection at most:
   * keeping it again moves it to that day. A day keeps `LIFE_REFLECTION_LIMIT` at most (`400 LIFE_REFLECTION_LIMIT_REACHED`).
   */
  async create(userId: number, dto: CreateLifeCheckInReflectionDto): Promise<LifeCheckInReflectionResponseDto> {
    const entry = (await this.reflectionRepository.query(
      'SELECT id FROM entries WHERE id = $1 AND user_id = $2 AND deleted_at IS NULL',
      [dto.entryId, userId],
    )) as { id: number }[];
    if (entry.length === 0) throw apiError(NotFoundException, 'ENTRY_NOT_FOUND');
    const id = await this.reflectionRepository.manager.transaction(async (manager) => {
      await lockList(manager, 'life_check_in_reflections', userId);
      const repository = manager.getRepository(LifeCheckInReflection);
      const existing = await repository.findOne({ where: { entryId: dto.entryId } });
      if (existing?.day === dto.day) return existing.id;
      if (await repository.count({ where: { userId, day: dto.day } }) >= LIFE_REFLECTION_LIMIT) {
        throw apiError(BadRequestException, 'LIFE_REFLECTION_LIMIT_REACHED', `At most ${LIFE_REFLECTION_LIMIT} reflections a day`);
      }
      if (existing) return (await repository.save(Object.assign(existing, { day: dto.day }))).id;
      return (await repository.save(repository.create({ userId, entryId: dto.entryId, day: dto.day }))).id;
    });
    const [row] = (await this.reflectionRepository.query(`${REFLECTIONS_SQL} AND r.id = $2`, [userId, id])) as LifeCheckInReflectionResponseDto[];
    return row;
  }

  /** Lets a reflection go; the entry stays as it is. */
  async delete(userId: number, id: number): Promise<{ success: boolean }> {
    const result = await this.reflectionRepository.delete({ id, userId });
    if (!result.affected) throw apiError(NotFoundException, 'LIFE_REFLECTION_NOT_FOUND');
    return { success: true };
  }
}
