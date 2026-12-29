import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { apiError } from '@/common/errors';
import { Diary, LifeArea, LifeSubArea } from '@/database/entities';
import {
  CreateLifeAreaDto,
  CreateLifeSubAreaDto,
  LIFE_AREA_LIMIT,
  LIFE_SUB_AREA_LIMIT,
  LifeAreaListResponseDto,
  LifeAreaResponseDto,
  LifeSubAreaResponseDto,
  UpdateLifeAreaDto,
  UpdateLifeSubAreaDto,
} from './dto';
import { datesOf, resolveLifeDates } from './life-dates';
import { assertAreaNotReadElsewhere } from './life-formulas';
import { applyOrder, lockList, nextPosition, withNameCheck } from './life-writes';

/**
 * The writer's Life ERP areas and the sub-areas that group metrics inside them (ADR 0029). An area is the writer's
 * alone: another writer's is answered as if it did not exist (`404 LIFE_AREA_NOT_FOUND`). An area may be tracked between
 * two dates, typed or taken from a life era; its metrics' periods outside them are not missing.
 */
@Injectable()
export class LifeAreasService {
  constructor(
    @InjectRepository(LifeArea)
    private readonly areaRepository: Repository<LifeArea>,
    @InjectRepository(LifeSubArea)
    private readonly subAreaRepository: Repository<LifeSubArea>,
  ) {}

  async list(userId: number): Promise<LifeAreaListResponseDto> {
    const areas = await this.areaRepository.find({ where: { userId }, order: { position: 'ASC', id: 'ASC' } });
    const counts = await this.activeMetricCounts(areas.map((area) => area.id));
    return { areas: areas.map((area) => toLifeAreaResponse(area, counts.get(area.id) ?? 0)), limit: LIFE_AREA_LIMIT };
  }

  /** One of the writer's areas, refused when it is not theirs. */
  async findOwn(userId: number, id: number): Promise<LifeArea> {
    const area = await this.areaRepository.findOne({ where: { id, userId } });
    if (!area) {
      throw apiError(NotFoundException, 'LIFE_AREA_NOT_FOUND');
    }
    return area;
  }

  async describe(userId: number, id: number): Promise<{ area: LifeAreaResponseDto; subAreas: LifeSubAreaResponseDto[] }> {
    const area = await this.findOwn(userId, id);
    const [counts, subAreas] = await Promise.all([
      this.activeMetricCounts([area.id]),
      this.subAreaRepository.find({ where: { areaId: area.id }, order: { position: 'ASC', id: 'ASC' } }),
    ]);
    return { area: toLifeAreaResponse(area, counts.get(area.id) ?? 0), subAreas: subAreas.map(toLifeSubAreaResponse) };
  }

  async create(userId: number, dto: CreateLifeAreaDto): Promise<LifeAreaResponseDto> {
    const dates = await resolveLifeDates(this.areaRepository.manager, userId, null, dto);
    await this.assertOwnDiary(userId, dto.diaryId);
    const area = await withNameCheck('LIFE_AREA_NAME_TAKEN', () => this.areaRepository.manager.transaction(async (manager) => {
      await lockList(manager, 'life_areas', userId);
      const repository = manager.getRepository(LifeArea);
      if (await repository.count({ where: { userId } }) >= LIFE_AREA_LIMIT) {
        throw apiError(BadRequestException, 'LIFE_AREA_LIMIT_REACHED', `Area limit reached (${LIFE_AREA_LIMIT})`);
      }
      return repository.save(repository.create({
        userId,
        name: dto.name,
        icon: dto.icon ?? null,
        color: dto.color ?? null,
        description: dto.description ?? null,
        ...dates,
        diaryId: dto.diaryId ?? null,
        tags: dto.tags ?? [],
        scoreWeight: dto.scoreWeight ?? 1,
        sensitive: dto.sensitive ?? false,
        position: await nextPosition(manager, 'life_areas', 'user_id', userId),
        archivedAt: null,
      }));
    }));
    return toLifeAreaResponse(area, 0);
  }

  async update(userId: number, id: number, dto: UpdateLifeAreaDto): Promise<LifeAreaResponseDto> {
    const area = await this.findOwn(userId, id);
    if (dto.name !== undefined) area.name = dto.name;
    if (dto.icon !== undefined) area.icon = dto.icon;
    if (dto.color !== undefined) area.color = dto.color;
    if (dto.description !== undefined) area.description = dto.description;
    if (dto.archived !== undefined) area.archivedAt = dto.archived ? (area.archivedAt ?? new Date()) : null;
    if (dto.diaryId !== undefined) {
      await this.assertOwnDiary(userId, dto.diaryId);
      area.diaryId = dto.diaryId;
    }
    if (dto.tags !== undefined) area.tags = dto.tags;
    if (dto.scoreWeight !== undefined) area.scoreWeight = dto.scoreWeight;
    if (dto.sensitive !== undefined) area.sensitive = dto.sensitive;
    Object.assign(area, await resolveLifeDates(this.areaRepository.manager, userId, datesOf(area), dto));
    const saved = await withNameCheck('LIFE_AREA_NAME_TAKEN', () => this.areaRepository.save(area));
    const counts = await this.activeMetricCounts([saved.id]);
    return toLifeAreaResponse(saved, counts.get(saved.id) ?? 0);
  }

  async reorder(userId: number, ids: number[]): Promise<LifeAreaListResponseDto> {
    await this.areaRepository.manager.transaction(async (manager) => {
      await lockList(manager, 'life_areas', userId);
      const existing = await manager.getRepository(LifeArea).find({ where: { userId }, select: { id: true } });
      await applyOrder(manager, 'life_areas', existing.map((area) => area.id), ids);
    });
    return this.list(userId);
  }

  /**
   * Deletes the area with its sub-areas, metrics, logs and every value, unless another area's formula reads one of its
   * metrics (`409 LIFE_METRIC_USED_IN_FORMULA`) or one of its logs feeds another area's metric (`409 LIFE_LOG_FEEDS_METRIC`).
   */
  async delete(userId: number, id: number): Promise<{ success: boolean }> {
    const area = await this.areaRepository.findOne({ where: { id, userId }, select: { id: true } });
    if (area) await assertAreaNotReadElsewhere(this.areaRepository, area.id);
    const result = await this.areaRepository.delete({ id, userId });
    if (!result.affected) {
      throw apiError(NotFoundException, 'LIFE_AREA_NOT_FOUND');
    }
    return { success: true };
  }

  async createSubArea(userId: number, areaId: number, dto: CreateLifeSubAreaDto): Promise<LifeSubAreaResponseDto> {
    const area = await this.findOwn(userId, areaId);
    const subArea = await withNameCheck('LIFE_SUB_AREA_NAME_TAKEN', () => this.areaRepository.manager.transaction(async (manager) => {
      await lockList(manager, 'life_sub_areas', area.id);
      const repository = manager.getRepository(LifeSubArea);
      if (await repository.count({ where: { areaId: area.id } }) >= LIFE_SUB_AREA_LIMIT) {
        throw apiError(BadRequestException, 'LIFE_SUB_AREA_LIMIT_REACHED', `Sub-area limit reached (${LIFE_SUB_AREA_LIMIT})`);
      }
      return repository.save(repository.create({
        areaId: area.id,
        name: dto.name,
        position: await nextPosition(manager, 'life_sub_areas', 'area_id', area.id),
      }));
    }));
    return toLifeSubAreaResponse(subArea);
  }

  async updateSubArea(userId: number, id: number, dto: UpdateLifeSubAreaDto): Promise<LifeSubAreaResponseDto> {
    const subArea = await this.findOwnSubArea(userId, id);
    subArea.name = dto.name;
    return toLifeSubAreaResponse(await withNameCheck('LIFE_SUB_AREA_NAME_TAKEN', () => this.subAreaRepository.save(subArea)));
  }

  /** Deletes the sub-area; its metrics stay in the area, ungrouped, with their values. */
  async deleteSubArea(userId: number, id: number): Promise<{ success: boolean }> {
    const subArea = await this.findOwnSubArea(userId, id);
    await this.subAreaRepository.delete({ id: subArea.id });
    return { success: true };
  }

  /** One of the writer's sub-areas, refused when its area is not theirs. */
  async findOwnSubArea(userId: number, id: number): Promise<LifeSubArea> {
    const subArea = await this.subAreaRepository
      .createQueryBuilder('subArea')
      .innerJoin(LifeArea, 'area', 'area.id = subArea.area_id')
      .where('subArea.id = :id AND area.user_id = :userId', { id, userId })
      .getOne();
    if (!subArea) {
      throw apiError(NotFoundException, 'LIFE_SUB_AREA_NOT_FOUND');
    }
    return subArea;
  }

  /** Refuses a diary that is not the writer's own (`404 DIARY_NOT_FOUND`); none is fine. */
  private async assertOwnDiary(userId: number, diaryId: number | null | undefined): Promise<void> {
    if (diaryId === null || diaryId === undefined) return;
    if (!(await this.areaRepository.manager.getRepository(Diary).exists({ where: { id: diaryId, userId } }))) {
      throw apiError(NotFoundException, 'DIARY_NOT_FOUND');
    }
  }

  /** How many metrics each area still tracks (archived ones left out). */
  private async activeMetricCounts(areaIds: number[]): Promise<Map<number, number>> {
    if (areaIds.length === 0) return new Map();
    const rows = (await this.areaRepository.query(
      `SELECT area_id AS "areaId", COUNT(*)::int AS count
         FROM life_metrics WHERE area_id = ANY($1::int[]) AND archived_at IS NULL GROUP BY area_id`,
      [areaIds],
    )) as { areaId: number; count: number }[];
    return new Map(rows.map((row) => [row.areaId, row.count]));
  }
}

export function toLifeAreaResponse(area: LifeArea, metricCount: number): LifeAreaResponseDto {
  return {
    id: area.id,
    name: area.name,
    icon: area.icon,
    color: area.color,
    description: area.description,
    position: area.position,
    startsOn: area.startsOn ?? null,
    endsOn: area.endsOn ?? null,
    eraId: area.eraId ?? null,
    diaryId: area.diaryId ?? null,
    tags: area.tags ?? [],
    scoreWeight: area.scoreWeight ?? 1,
    sensitive: Boolean(area.sensitive),
    archived: area.archivedAt !== null,
    metricCount,
    createdAt: area.createdAt,
    updatedAt: area.updatedAt,
  };
}

export function toLifeSubAreaResponse(subArea: LifeSubArea): LifeSubAreaResponseDto {
  return { id: subArea.id, areaId: subArea.areaId, name: subArea.name, position: subArea.position };
}
