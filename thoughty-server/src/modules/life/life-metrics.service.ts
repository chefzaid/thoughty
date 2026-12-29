import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { apiError } from '@/common/errors';
import { LifeArea, LifeMetric, LifeScale, LifeSubArea } from '@/database/entities';
import {
  CreateLifeMetricDto,
  LIFE_METRIC_LIMIT,
  LIFE_SUB_AREA_LIMIT,
  LifeAreaDetailResponseDto,
  LifeMetricResponseDto,
  LifeMetricSuccessionResponseDto,
  SucceedLifeMetricDto,
  UpdateLifeMetricDto,
} from './dto';
import { LifeAreasService } from './life-areas.service';
import { resolveCounterSources } from './life-counters';
import { assertLifeDates, datesOf, dayBefore, resolveLifeDates } from './life-dates';
import { assertNotReadByFormula, resolveLifeFormula, saveLifeFormulaInputs } from './life-formulas';
import { resolveLogFeed } from './life-log-feeds';
import { definitionOf, numberOf, resolveDefinition, resolveRollup, type LifeMetricDefinition } from './life-metric-definition';
import { planOf, resolveMetricPlan, storedPlan } from './life-metric-plan';
import { applyOrder, lockList, nextPosition, withNameCheck } from './life-writes';

/** A metric's definition with the scale preset it follows, if any. */
interface ScaledDefinition {
  definition: LifeMetricDefinition;
  scaleId: number | null;
}

/**
 * The metrics the writer defines in an area (ADR 0029). A change that would read recorded values differently is not
 * an edit: a metric with values keeps its type, frequency and a duration's unit of time (`409
 * LIFE_METRIC_HAS_VALUES`), and a range or options that still hold every value (`409 LIFE_METRIC_VALUES_OUT_OF_RANGE`);
 * its name, words, a number's unit, help, direction, sub-area, dates and place change freely. A real change of
 * definition is a new metric that succeeds the old one (`succeed`). A rating may follow one of the writer's scale
 * presets, whose range and words it keeps a copy of.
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
    // A successor is always in its predecessor's area
    const successors = new Map(metrics.flatMap((metric) => (metric.replacesMetricId === null ? [] : [[metric.replacesMetricId, metric.id] as const])));
    return {
      area,
      subAreas,
      metrics: metrics.map((metric) => toLifeMetricResponse(metric, counts.get(metric.id) ?? 0, successors.get(metric.id) ?? null)),
      limits: { subAreas: LIFE_SUB_AREA_LIMIT, metrics: LIFE_METRIC_LIMIT },
    };
  }

  /** Every metric of every area of the writer's, archived ones included, by area in the areas' order and then in the writer's. */
  async listAll(userId: number): Promise<LifeMetricResponseDto[]> {
    const metrics = await this.metricRepository
      .createQueryBuilder('metric')
      .innerJoin(LifeArea, 'area', 'area.id = metric.area_id')
      .where('area.user_id = :userId', { userId })
      .orderBy('area.position', 'ASC')
      .addOrderBy('area.id', 'ASC')
      .addOrderBy('metric.position', 'ASC')
      .addOrderBy('metric.id', 'ASC')
      .getMany();
    const counts = await this.valueCounts(metrics.map((metric) => metric.id));
    const successors = new Map(metrics.flatMap((metric) => (metric.replacesMetricId === null ? [] : [[metric.replacesMetricId, metric.id] as const])));
    return metrics.map((metric) => toLifeMetricResponse(metric, counts.get(metric.id) ?? 0, successors.get(metric.id) ?? null));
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
    const scaled = await this.scaledDefinition(userId, null, dto);
    const sources = await resolveCounterSources(this.metricRepository, userId, scaled.definition.type, null, dto);
    const feed = await resolveLogFeed(this.metricRepository, userId, scaled.definition.type, null, dto);
    const rollup = resolveRollup(scaled.definition.type, dto.frequency, dto.rollup, null);
    const plan = resolveMetricPlan({ definition: scaled.definition, frequency: dto.frequency, direction: dto.direction ?? 'higher' }, dto, null);
    const dates = await resolveLifeDates(this.metricRepository.manager, userId, null, dto);
    const subAreaId = await this.checkSubArea(area.id, dto.subAreaId ?? null);
    const metric = await withNameCheck('LIFE_METRIC_NAME_TAKEN', () => this.metricRepository.manager.transaction(async (manager) => {
      await lockList(manager, 'life_metrics', area.id);
      const repository = manager.getRepository(LifeMetric);
      await assertRoom(repository, area.id);
      const formula = await resolveLifeFormula(manager, { userId, metricId: null, type: scaled.definition.type, frequency: dto.frequency }, dto.formula, null);
      const saved = await repository.save(repository.create({
        areaId: area.id,
        subAreaId,
        name: dto.name,
        helpText: dto.helpText ?? null,
        frequency: dto.frequency,
        direction: dto.direction ?? 'higher',
        ...storedDefinition(scaled.definition),
        scaleId: scaled.scaleId,
        ...dates,
        replacesMetricId: null,
        position: await nextPosition(manager, 'life_metrics', 'area_id', area.id),
        ...sources,
        ...feed,
        rollup,
        ...storedPlan(plan),
        scoreWeight: dto.scoreWeight ?? 1,
        formula: formula.formula,
        checkIn: asksInCheckIn(scaled.definition, dto.checkIn ?? true),
        archivedAt: null,
      }));
      if (formula.inputIds.length > 0) await saveLifeFormulaInputs(manager, saved.id, formula.inputIds);
      return saved;
    }));
    return toLifeMetricResponse(metric, 0);
  }

  async update(userId: number, id: number, dto: UpdateLifeMetricDto): Promise<LifeMetricResponseDto> {
    const metric = await this.findOwn(userId, id);
    const current = definitionOf(metric);
    const { definition, scaleId } = await this.scaledDefinition(userId, metric, dto);
    const frequency = dto.frequency ?? metric.frequency;
    const valueCount = (await this.valueCounts([metric.id])).get(metric.id) ?? 0;
    if (valueCount > 0) {
      const unitOfTime = definition.type === 'duration' && definition.unit !== current.unit;
      if (definition.type !== current.type || frequency !== metric.frequency || unitOfTime) {
        throw apiError(ConflictException, 'LIFE_METRIC_HAS_VALUES');
      }
      await this.assertValuesFit(metric.id, definition);
    }
    const rollup = resolveRollup(definition.type, frequency, dto.rollup, metric.rollup);
    const plan = resolveMetricPlan({ definition, frequency, direction: dto.direction ?? metric.direction }, dto, planOf(metric));
    // A formula may read the metric bare through its roll-up
    const rollupGone = metric.rollup !== null && rollup === null;
    if (definition.type !== current.type || frequency !== metric.frequency || rollupGone) await assertNotReadByFormula(this.metricRepository, metric.id);
    const wasFormula = metric.type === 'formula';
    const sources = await resolveCounterSources(this.metricRepository, userId, definition.type, metric.type === 'counter' ? metric : null, dto);
    const feed = await resolveLogFeed(this.metricRepository, userId, definition.type, metric.type === 'log' ? metric : null, dto);
    const dates = await resolveLifeDates(this.metricRepository.manager, userId, datesOf(metric), dto);
    if (dto.subAreaId !== undefined) metric.subAreaId = await this.checkSubArea(metric.areaId, dto.subAreaId);
    if (dto.name !== undefined) metric.name = dto.name;
    if (dto.helpText !== undefined) metric.helpText = dto.helpText;
    if (dto.direction !== undefined) metric.direction = dto.direction;
    if (dto.checkIn !== undefined) metric.checkIn = dto.checkIn;
    if (dto.scoreWeight !== undefined) metric.scoreWeight = dto.scoreWeight;
    if (dto.archived !== undefined) metric.archivedAt = dto.archived ? (metric.archivedAt ?? new Date()) : null;
    Object.assign(metric, storedDefinition(definition), { frequency, scaleId, rollup }, storedPlan(plan), dates, sources, feed);
    metric.checkIn = asksInCheckIn(definition, metric.checkIn);
    const saved = await withNameCheck('LIFE_METRIC_NAME_TAKEN', () => this.saveWithFormula(userId, metric, wasFormula, dto.formula));
    const successor = await this.metricRepository.findOne({ where: { replacesMetricId: saved.id }, select: { id: true } });
    return toLifeMetricResponse(saved, valueCount, successor?.id ?? null);
  }

  /**
   * Redefines a metric as a new one that succeeds it (ADR 0029 › Versioning): the new metric takes the old one's place,
   * from `startsOn`; the old one is archived with its values and definition, and ends the day before (or earlier, if it
   * already did). A metric has one successor at most (`409 LIFE_METRIC_SUCCEEDED`), and an archived one none
   * (`409 LIFE_METRIC_ARCHIVED`). The successor may keep the name, as names are unique among tracked metrics only.
   */
  async succeed(userId: number, id: number, dto: SucceedLifeMetricDto): Promise<LifeMetricSuccessionResponseDto> {
    const old = await this.findOwn(userId, id);
    if (old.archivedAt !== null) throw apiError(ConflictException, 'LIFE_METRIC_ARCHIVED');
    if (await this.metricRepository.count({ where: { replacesMetricId: old.id } })) throw apiError(ConflictException, 'LIFE_METRIC_SUCCEEDED');
    const endsOn = dto.endsOn ?? null;
    assertLifeDates({ startsOn: dto.startsOn, endsOn });
    // The old metric must have at least one day of its own left
    assertLifeDates({ startsOn: old.startsOn, endsOn: dayBefore(dto.startsOn) });
    const scaled = await this.scaledDefinition(userId, null, dto);
    const sources = await resolveCounterSources(this.metricRepository, userId, scaled.definition.type, null, dto);
    const feed = await resolveLogFeed(this.metricRepository, userId, scaled.definition.type, null, dto);
    const rollup = resolveRollup(scaled.definition.type, dto.frequency, dto.rollup, null);
    const plan = resolveMetricPlan({ definition: scaled.definition, frequency: dto.frequency, direction: dto.direction ?? 'higher' }, dto, null);
    const subAreaId = dto.subAreaId === undefined ? old.subAreaId : await this.checkSubArea(old.areaId, dto.subAreaId);
    const valueCount = (await this.valueCounts([old.id])).get(old.id) ?? 0;
    const [predecessor, successor] = await withNameCheck('LIFE_METRIC_NAME_TAKEN', () => this.metricRepository.manager.transaction(async (manager) => {
      await lockList(manager, 'life_metrics', old.areaId);
      const repository = manager.getRepository(LifeMetric);
      await assertRoom(repository, old.areaId);
      const formula = await resolveLifeFormula(manager, { userId, metricId: null, type: scaled.definition.type, frequency: dto.frequency }, dto.formula, null);
      const oldEnd = old.endsOn !== null && old.endsOn < dto.startsOn ? old.endsOn : dayBefore(dto.startsOn);
      // Archived first, so its name is free for the successor
      const archived = await repository.save(Object.assign(old, { archivedAt: new Date(), endsOn: oldEnd, eraId: null }));
      const created = await repository.save(repository.create({
        areaId: old.areaId,
        subAreaId,
        name: dto.name,
        helpText: dto.helpText ?? null,
        frequency: dto.frequency,
        direction: dto.direction ?? 'higher',
        ...storedDefinition(scaled.definition),
        scaleId: scaled.scaleId,
        startsOn: dto.startsOn,
        endsOn,
        eraId: null,
        replacesMetricId: archived.id,
        position: archived.position,
        ...sources,
        ...feed,
        rollup,
        ...storedPlan(plan),
        scoreWeight: dto.scoreWeight ?? archived.scoreWeight,
        formula: formula.formula,
        checkIn: asksInCheckIn(scaled.definition, dto.checkIn ?? archived.checkIn),
        archivedAt: null,
      }));
      if (formula.inputIds.length > 0) await saveLifeFormulaInputs(manager, created.id, formula.inputIds);
      return [archived, created] as const;
    }));
    return {
      predecessor: toLifeMetricResponse(predecessor, valueCount, successor.id),
      successor: toLifeMetricResponse(successor, 0),
    };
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

  /** Deletes the metric with every value it holds, unless a formula reads it (`409 LIFE_METRIC_USED_IN_FORMULA`). */
  async delete(userId: number, id: number): Promise<{ success: boolean }> {
    const metric = await this.findOwn(userId, id);
    await assertNotReadByFormula(this.metricRepository, metric.id);
    await this.metricRepository.delete({ id: metric.id });
    return { success: true };
  }

  /**
   * Saves a changed metric with its formula (ADR 0031): a formula, or a metric that was one, is saved under the area's
   * metrics lock with the metrics it now reads, checked for loops; another metric refuses a formula.
   */
  private async saveWithFormula(userId: number, metric: LifeMetric, wasFormula: boolean, given: string | null | undefined): Promise<LifeMetric> {
    const target = { userId, metricId: metric.id, type: metric.type, frequency: metric.frequency };
    if (!wasFormula && metric.type !== 'formula') {
      metric.formula = (await resolveLifeFormula(this.metricRepository, target, given, null)).formula;
      return this.metricRepository.save(metric);
    }
    return this.metricRepository.manager.transaction(async (manager) => {
      await lockList(manager, 'life_metrics', metric.areaId);
      const resolved = await resolveLifeFormula(manager, target, given, wasFormula ? metric.formula : null);
      metric.formula = resolved.formula;
      const saved = await manager.getRepository(LifeMetric).save(metric);
      await saveLifeFormulaInputs(manager, metric.id, resolved.inputIds);
      return saved;
    });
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

  /**
   * The definition `changes` give `metric` (none for a new one), with the scale preset it follows: a rating given a
   * preset (or keeping one) takes the preset's range and words over any sent; another type, or `scaleId: null`, follows
   * none and keeps the words it has. A preset of another writer's is `404 LIFE_SCALE_NOT_FOUND`, and one on another
   * type `400 LIFE_METRIC_SCALE_INVALID`.
   */
  private async scaledDefinition(
    userId: number,
    metric: LifeMetric | null,
    changes: CreateLifeMetricDto | UpdateLifeMetricDto,
  ): Promise<ScaledDefinition> {
    const type = changes.type ?? metric?.type ?? 'rating';
    const scaleId = changes.scaleId !== undefined ? changes.scaleId : (metric?.scaleId ?? null);
    const current = metric ? definitionOf(metric) : null;
    if (scaleId === null || (changes.scaleId === undefined && type !== 'rating')) {
      return { definition: resolveDefinition(current, changes), scaleId: null };
    }
    if (type !== 'rating') {
      throw apiError(BadRequestException, 'LIFE_METRIC_SCALE_INVALID', 'Only a rating follows a scale preset');
    }
    const scale = await this.metricRepository.manager.getRepository(LifeScale).findOne({ where: { id: scaleId, userId } });
    if (!scale) throw apiError(NotFoundException, 'LIFE_SCALE_NOT_FOUND');
    const definition = resolveDefinition(current, { ...changes, minValue: scale.minValue, maxValue: scale.maxValue, labels: scale.labels });
    return { definition, scaleId: scale.id };
  }

  /** Refuses a range that would leave a recorded number outside it, or options that leave out a recorded choice. */
  private async assertValuesFit(metricId: number, definition: LifeMetricDefinition): Promise<void> {
    const [{ outside }] = (await this.metricRepository.query(
      `SELECT COUNT(*)::int AS outside FROM life_metric_values
        WHERE metric_id = $1 AND (
          (number_value IS NOT NULL AND (($2::numeric IS NOT NULL AND number_value < $2::numeric) OR ($3::numeric IS NOT NULL AND number_value > $3::numeric)
                                         OR ($5::numeric IS NOT NULL AND mod(number_value - $2::numeric, $5::numeric) <> 0)))
          OR (choice_value IS NOT NULL AND NOT choice_value = ANY($4::int[])))`,
      // A rating's values also stay on its steps
      [metricId, definition.minValue, definition.maxValue, definition.labels.map((option) => option.value), definition.type === 'rating' ? (definition.step ?? 1) : null],
    )) as { outside: number }[];
    if (outside > 0) {
      throw apiError(ConflictException, 'LIFE_METRIC_VALUES_OUT_OF_RANGE', `${outside} value(s) fall outside this range, these steps or these options`);
    }
  }
}

export function storedDefinition(definition: LifeMetricDefinition): Pick<LifeMetric, 'type' | 'minValue' | 'maxValue' | 'unit' | 'labels' | 'step'> {
  return {
    type: definition.type,
    minValue: definition.minValue === null ? null : String(definition.minValue),
    maxValue: definition.maxValue === null ? null : String(definition.maxValue),
    unit: definition.unit,
    labels: definition.labels,
    step: definition.step ? String(definition.step) : null,
  };
}

/** The types that work themselves out, which the check-in never asks for. */
const WORKED_OUT_TYPES: readonly LifeMetricDefinition['type'][] = ['counter', 'formula', 'log', 'mood'];

/** Whether the check-in asks for a metric: as the writer chose, but never for one that works itself out (a counter, a formula, a log or the journal's mood). */
function asksInCheckIn(definition: LifeMetricDefinition, chosen: boolean): boolean {
  return !WORKED_OUT_TYPES.includes(definition.type) && chosen;
}

/** Refuses one more metric in a full area (`400 LIFE_METRIC_LIMIT_REACHED`), archived ones counted. */
async function assertRoom(repository: Repository<LifeMetric>, areaId: number): Promise<void> {
  if (await repository.count({ where: { areaId } }) >= LIFE_METRIC_LIMIT) {
    throw apiError(BadRequestException, 'LIFE_METRIC_LIMIT_REACHED', `Metric limit reached (${LIFE_METRIC_LIMIT})`);
  }
}

export function toLifeMetricResponse(metric: LifeMetric, valueCount: number, replacedByMetricId: number | null = null): LifeMetricResponseDto {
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
    step: numberOf(metric.step ?? null),
    unit: metric.unit,
    labels: metric.labels ?? [],
    scaleId: metric.scaleId ?? null,
    startsOn: metric.startsOn ?? null,
    endsOn: metric.endsOn ?? null,
    eraId: metric.eraId ?? null,
    replacesMetricId: metric.replacesMetricId ?? null,
    replacedByMetricId,
    position: metric.position,
    checkIn: metric.checkIn ?? true,
    counterTags: metric.counterTags ?? [],
    counterPersonIds: metric.counterPersonIds ?? [],
    counterGroups: metric.counterGroups ?? [],
    formula: metric.formula ?? null,
    rollup: metric.rollup ?? null,
    logId: metric.logId ?? null,
    logFieldId: metric.logFieldId ?? null,
    logFilterFieldId: metric.logFilterFieldId ?? null,
    logFilterValue: metric.logFilterValue ?? null,
    ...planOf(metric),
    scoreWeight: metric.scoreWeight ?? 1,
    archived: metric.archivedAt !== null,
    valueCount,
  };
}
