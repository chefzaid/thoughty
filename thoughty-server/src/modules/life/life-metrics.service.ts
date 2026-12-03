import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { apiError } from '@/common/errors';
import { LifeArea, LifeMetric, LifeSubArea } from '@/database/entities';
import {
  CreateLifeMetricDto,
  LIFE_METRIC_LIMIT,
  LIFE_SUB_AREA_LIMIT,
  LifeAreaDetailResponseDto,
  LifeMetricResponseDto,
  UpdateLifeMetricDto,
} from './dto';
import { LifeAreasService } from './life-areas.service';
import { definitionOf, numberOf, resolveDefinition, type LifeMetricDefinition } from './life-metric-definition';
import { applyOrder, lockList, nextPosition, withNameCheck } from './life-writes';

/**
 * The metrics the writer defines in an area (ADR 0029). A change that would read recorded values differently is not
 * an edit: a metric with values keeps its type, frequency and a duration's unit of time (`409
 * LIFE_METRIC_HAS_VALUES`), and a range or options that still hold every value (`409 LIFE_METRIC_VALUES_OUT_OF_RANGE`);
 * its name, words, a number's unit, help, direction, sub-area and place change freely.
 */
@Injectable()
export class LifeMetricsService {
  constructor(
    @InjectRepository(LifeMetric)
    private readonly metricRepository: Repository<LifeMetric>,
    private readonly areas: LifeAreasService,
  ) {}

  /** The area with its sub-areas and every metric, archived ones included, in the writer's order. */
  async describeArea(userId: number, areaId: number): Promise<LifeAreaDetailResponseDto> {
    const { area, subAreas } = await this.areas.describe(userId, areaId);
    const metrics = await this.metricRepository.find({ where: { areaId }, order: { position: 'ASC', id: 'ASC' } });
    const counts = await this.valueCounts(metrics.map((metric) => metric.id));
    return {
      area,
      subAreas,
      metrics: metrics.map((metric) => toLifeMetricResponse(metric, counts.get(metric.id) ?? 0)),
      limits: { subAreas: LIFE_SUB_AREA_LIMIT, metrics: LIFE_METRIC_LIMIT },
    };
  }

  /** One of the writer's metrics, refused when its area is not theirs. */
  async findOwn(userId: number, id: number): Promise<LifeMetric> {
    const metric = await this.metricRepository
      .createQueryBuilder('metric')
      .innerJoin(LifeArea, 'area', 'area.id = metric.area_id')
      .where('metric.id = :id AND area.user_id = :userId', { id, userId })
      .getOne();
    if (!metric) {
      throw apiError(NotFoundException, 'LIFE_METRIC_NOT_FOUND');
    }
    return metric;
  }

  async create(userId: number, areaId: number, dto: CreateLifeMetricDto): Promise<LifeMetricResponseDto> {
    const area = await this.areas.findOwn(userId, areaId);
    const definition = resolveDefinition(null, dto);
    const subAreaId = await this.checkSubArea(area.id, dto.subAreaId ?? null);
    const metric = await withNameCheck('LIFE_METRIC_NAME_TAKEN', () => this.metricRepository.manager.transaction(async (manager) => {
      await lockList(manager, 'life_metrics', area.id);
      const repository = manager.getRepository(LifeMetric);
      if (await repository.count({ where: { areaId: area.id } }) >= LIFE_METRIC_LIMIT) {
        throw apiError(BadRequestException, 'LIFE_METRIC_LIMIT_REACHED', `Metric limit reached (${LIFE_METRIC_LIMIT})`);
      }
      return repository.save(repository.create({
        areaId: area.id,
        subAreaId,
        name: dto.name,
        helpText: dto.helpText ?? null,
        frequency: dto.frequency,
        direction: dto.direction ?? 'higher',
        ...storedDefinition(definition),
        position: await nextPosition(manager, 'life_metrics', 'area_id', area.id),
        archivedAt: null,
      }));
    }));
    return toLifeMetricResponse(metric, 0);
  }

  async update(userId: number, id: number, dto: UpdateLifeMetricDto): Promise<LifeMetricResponseDto> {
    const metric = await this.findOwn(userId, id);
    const current = definitionOf(metric);
    const definition = resolveDefinition(current, dto);
    const frequency = dto.frequency ?? metric.frequency;
    const valueCount = (await this.valueCounts([metric.id])).get(metric.id) ?? 0;
    if (valueCount > 0) {
      const unitOfTime = definition.type === 'duration' && definition.unit !== current.unit;
      if (definition.type !== current.type || frequency !== metric.frequency || unitOfTime) {
        throw apiError(ConflictException, 'LIFE_METRIC_HAS_VALUES');
      }
      await this.assertValuesFit(metric.id, definition);
    }
    if (dto.subAreaId !== undefined) metric.subAreaId = await this.checkSubArea(metric.areaId, dto.subAreaId);
    if (dto.name !== undefined) metric.name = dto.name;
    if (dto.helpText !== undefined) metric.helpText = dto.helpText;
    if (dto.direction !== undefined) metric.direction = dto.direction;
    if (dto.archived !== undefined) metric.archivedAt = dto.archived ? (metric.archivedAt ?? new Date()) : null;
    Object.assign(metric, storedDefinition(definition), { frequency });
    const saved = await withNameCheck('LIFE_METRIC_NAME_TAKEN', () => this.metricRepository.save(metric));
    return toLifeMetricResponse(saved, valueCount);
  }

  async reorder(userId: number, areaId: number, ids: number[]): Promise<LifeAreaDetailResponseDto> {
    const area = await this.areas.findOwn(userId, areaId);
    await this.metricRepository.manager.transaction(async (manager) => {
      await lockList(manager, 'life_metrics', area.id);
      const existing = await manager.getRepository(LifeMetric).find({ where: { areaId: area.id }, select: { id: true } });
      await applyOrder(manager, 'life_metrics', existing.map((metric) => metric.id), ids);
    });
    return this.describeArea(userId, area.id);
  }

  /** Deletes the metric with every value it holds. */
  async delete(userId: number, id: number): Promise<{ success: boolean }> {
    const metric = await this.findOwn(userId, id);
    await this.metricRepository.delete({ id: metric.id });
    return { success: true };
  }

  /** How many periods hold a value, for each metric. */
  async valueCounts(metricIds: number[]): Promise<Map<number, number>> {
    if (metricIds.length === 0) return new Map();
    const rows = (await this.metricRepository.query(
      `SELECT metric_id AS "metricId", COUNT(*)::int AS count
         FROM life_metric_values WHERE metric_id = ANY($1::int[]) GROUP BY metric_id`,
      [metricIds],
    )) as { metricId: number; count: number }[];
    return new Map(rows.map((row) => [row.metricId, row.count]));
  }

  /** The sub-area a metric is put in, which must be its area's (`404 LIFE_SUB_AREA_NOT_FOUND`), or none. */
  private async checkSubArea(areaId: number, subAreaId: number | null): Promise<number | null> {
    if (subAreaId === null) return null;
    const found = await this.metricRepository.manager.getRepository(LifeSubArea).count({ where: { id: subAreaId, areaId } });
    if (!found) {
      throw apiError(NotFoundException, 'LIFE_SUB_AREA_NOT_FOUND');
    }
    return subAreaId;
  }

  /** Refuses a range that would leave a recorded number outside it, or options that leave out a recorded choice. */
  private async assertValuesFit(metricId: number, definition: LifeMetricDefinition): Promise<void> {
    const [{ outside }] = (await this.metricRepository.query(
      `SELECT COUNT(*)::int AS outside FROM life_metric_values
        WHERE metric_id = $1 AND (
          (number_value IS NOT NULL AND (($2::numeric IS NOT NULL AND number_value < $2::numeric) OR ($3::numeric IS NOT NULL AND number_value > $3::numeric)))
          OR (choice_value IS NOT NULL AND NOT choice_value = ANY($4::int[])))`,
      [metricId, definition.minValue, definition.maxValue, definition.labels.map((option) => option.value)],
    )) as { outside: number }[];
    if (outside > 0) {
      throw apiError(ConflictException, 'LIFE_METRIC_VALUES_OUT_OF_RANGE', `${outside} value(s) fall outside this range or these options`);
    }
  }
}

export function storedDefinition(definition: LifeMetricDefinition): Pick<LifeMetric, 'type' | 'minValue' | 'maxValue' | 'unit' | 'labels'> {
  return {
    type: definition.type,
    minValue: definition.minValue === null ? null : String(definition.minValue),
    maxValue: definition.maxValue === null ? null : String(definition.maxValue),
    unit: definition.unit,
    labels: definition.labels,
  };
}

export function toLifeMetricResponse(metric: LifeMetric, valueCount: number): LifeMetricResponseDto {
  return {
    id: metric.id,
    areaId: metric.areaId,
    subAreaId: metric.subAreaId,
    name: metric.name,
    helpText: metric.helpText,
    type: metric.type,
    frequency: metric.frequency as LifeMetricResponseDto['frequency'],
    direction: metric.direction,
    minValue: numberOf(metric.minValue),
    maxValue: numberOf(metric.maxValue),
    unit: metric.unit,
    labels: metric.labels ?? [],
    position: metric.position,
    archived: metric.archivedAt !== null,
    valueCount,
  };
}
