import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { apiError } from '@/common/errors';
import { LifeScale } from '@/database/entities';
import { CreateLifeScaleDto, LIFE_SCALE_LIMIT, LifeScaleListResponseDto, LifeScaleResponseDto, UpdateLifeScaleDto } from './dto';
import { ratingDefinition } from './life-metric-definition';
import { lockList, withNameCheck } from './life-writes';

/**
 * The writer's scale presets (ADR 0029 › Scales and labels): rating scales with their words, shared by the ratings that
 * point to them. Each such rating keeps a copy of its preset's range and words, written again whenever the preset
 * changes, so its values are always checked against its own definition and keep their words if the preset goes.
 */
@Injectable()
export class LifeScalesService {
  constructor(
    @InjectRepository(LifeScale)
    private readonly scaleRepository: Repository<LifeScale>,
  ) {}

  async list(userId: number): Promise<LifeScaleListResponseDto> {
    const scales = await this.scaleRepository.find({ where: { userId }, order: { name: 'ASC', id: 'ASC' } });
    const counts = await this.metricCounts(scales.map((scale) => scale.id));
    return { scales: scales.map((scale) => toLifeScaleResponse(scale, counts.get(scale.id) ?? 0)), limit: LIFE_SCALE_LIMIT };
  }

  /** One of the writer's presets, refused when it is not theirs (`404 LIFE_SCALE_NOT_FOUND`). */
  async findOwn(userId: number, id: number): Promise<LifeScale> {
    const scale = await this.scaleRepository.findOne({ where: { id, userId } });
    if (!scale) throw apiError(NotFoundException, 'LIFE_SCALE_NOT_FOUND');
    return scale;
  }

  async create(userId: number, dto: CreateLifeScaleDto): Promise<LifeScaleResponseDto> {
    const definition = ratingDefinition(dto.minValue, dto.maxValue, dto.labels);
    const scale = await withNameCheck('LIFE_SCALE_NAME_TAKEN', () => this.scaleRepository.manager.transaction(async (manager) => {
      await lockList(manager, 'life_scales', userId);
      const repository = manager.getRepository(LifeScale);
      if (await repository.count({ where: { userId } }) >= LIFE_SCALE_LIMIT) {
        throw apiError(BadRequestException, 'LIFE_SCALE_LIMIT_REACHED', `Scale limit reached (${LIFE_SCALE_LIMIT})`);
      }
      return repository.save(repository.create({
        userId, name: dto.name, minValue: definition.minValue!, maxValue: definition.maxValue!, labels: definition.labels,
      }));
    }));
    return toLifeScaleResponse(scale, 0);
  }

  /**
   * Renames the preset or changes its scale and words, and every rating that uses it with it, in one write. A range
   * that would leave out a value of one of them is refused (`409 LIFE_METRIC_VALUES_OUT_OF_RANGE`).
   */
  async update(userId: number, id: number, dto: UpdateLifeScaleDto): Promise<LifeScaleResponseDto> {
    const scale = await this.findOwn(userId, id);
    const definition = ratingDefinition(dto.minValue ?? scale.minValue, dto.maxValue ?? scale.maxValue, dto.labels ?? scale.labels);
    const saved = await withNameCheck('LIFE_SCALE_NAME_TAKEN', () => this.scaleRepository.manager.transaction(async (manager) => {
      const [{ outside }] = (await manager.query(
        `SELECT (SELECT COUNT(*) FROM life_metric_values v JOIN life_metrics m ON m.id = v.metric_id
                  WHERE m.scale_id = $1 AND v.number_value IS NOT NULL AND (v.number_value < $2 OR v.number_value > $3))
              + (SELECT COUNT(*) FROM life_metrics m WHERE m.scale_id = $1 AND (m.target < $2 OR m.target > $3)) AS outside`,
        [scale.id, definition.minValue, definition.maxValue],
      )) as { outside: number | string }[];
      if (Number(outside) > 0) {
        // A rating's target is one of its values too (slice 12)
        throw apiError(ConflictException, 'LIFE_METRIC_VALUES_OUT_OF_RANGE', `${outside} value(s) or target(s) fall outside this scale`);
      }
      Object.assign(scale, { name: dto.name ?? scale.name, minValue: definition.minValue!, maxValue: definition.maxValue!, labels: definition.labels });
      const written = await manager.getRepository(LifeScale).save(scale);
      await manager.query(
        `UPDATE life_metrics SET min_value = $2, max_value = $3, labels = $4::jsonb, updated_at = CURRENT_TIMESTAMP WHERE scale_id = $1`,
        [scale.id, written.minValue, written.maxValue, JSON.stringify(written.labels)],
      );
      return written;
    }));
    const counts = await this.metricCounts([saved.id]);
    return toLifeScaleResponse(saved, counts.get(saved.id) ?? 0);
  }

  /** Deletes the preset; its ratings keep its scale and words as their own. */
  async delete(userId: number, id: number): Promise<{ success: boolean }> {
    const result = await this.scaleRepository.delete({ id, userId });
    if (!result.affected) throw apiError(NotFoundException, 'LIFE_SCALE_NOT_FOUND');
    return { success: true };
  }

  /** How many metrics use each preset, archived ones included. */
  private async metricCounts(scaleIds: number[]): Promise<Map<number, number>> {
    if (scaleIds.length === 0) return new Map();
    const rows = (await this.scaleRepository.query(
      `SELECT scale_id AS "scaleId", COUNT(*)::int AS count FROM life_metrics WHERE scale_id = ANY($1::int[]) GROUP BY scale_id`,
      [scaleIds],
    )) as { scaleId: number; count: number }[];
    return new Map(rows.map((row) => [row.scaleId, row.count]));
  }
}

export function toLifeScaleResponse(scale: LifeScale, metricCount: number): LifeScaleResponseDto {
  return { id: scale.id, name: scale.name, minValue: scale.minValue, maxValue: scale.maxValue, labels: scale.labels ?? [], metricCount };
}
