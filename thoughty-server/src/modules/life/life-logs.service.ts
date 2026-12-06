import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { apiError } from '@/common/errors';
import { LifeArea, LifeLog, LifeLogField } from '@/database/entities';
import {
  CreateLifeLogDto,
  CreateLifeLogFieldDto,
  LIFE_LOG_FIELD_LIMIT,
  LIFE_LOG_ITEM_LIMIT,
  LIFE_LOG_LIMIT,
  LifeLogFieldResponseDto,
  LifeLogListResponseDto,
  LifeLogResponseDto,
  UpdateLifeLogDto,
  UpdateLifeLogFieldDto,
} from './dto';
import { LifeAreasService } from './life-areas.service';
import { assertNotFeedingMetric, SUMMED_FIELD_TYPES } from './life-log-feeds';
import { fieldDefinitionOf, resolveFieldDefinition, type LifeLogFieldDefinition } from './life-log-fields';
import { numberOf } from './life-metric-definition';
import { lockList, nextPosition, withNameCheck } from './life-writes';

/** Names are matched as the database's unique indexes compare them: ignoring case. */
const nameKey = (name: string) => name.toLowerCase();

/**
 * The logs the writer keeps in an area and the fields their items fill (ADR 0029 › Logs). A log is the writer's alone,
 * through its area: another writer's is answered as if it did not exist (`404 LIFE_LOG_NOT_FOUND`). A field that items
 * fill keeps its type (`409 LIFE_LOG_FIELD_HAS_VALUES`), and a range or options that still hold every value (`409
 * LIFE_METRIC_VALUES_OUT_OF_RANGE`); its name and words change freely.
 */
@Injectable()
export class LifeLogsService {
  constructor(
    @InjectRepository(LifeLog)
    private readonly logRepository: Repository<LifeLog>,
    @InjectRepository(LifeLogField)
    private readonly fieldRepository: Repository<LifeLogField>,
    private readonly areas: LifeAreasService,
  ) {}

  /** The area's logs in their order, archived ones included, each with its fields and how many items it holds. */
  async list(userId: number, areaId: number): Promise<LifeLogListResponseDto> {
    const area = await this.areas.findOwn(userId, areaId);
    const logs = await this.logRepository.find({ where: { areaId: area.id }, order: { position: 'ASC', id: 'ASC' } });
    return { logs: await this.described(logs), limits: { logs: LIFE_LOG_LIMIT, fields: LIFE_LOG_FIELD_LIMIT, items: LIFE_LOG_ITEM_LIMIT } };
  }

  /** Every log of the writer's, by area in the areas' order and then in their own, each with its fields and item count. */
  async listAll(userId: number): Promise<LifeLogResponseDto[]> {
    const logs = await this.logRepository
      .createQueryBuilder('log')
      .innerJoin(LifeArea, 'area', 'area.id = log.area_id')
      .where('area.user_id = :userId', { userId })
      .orderBy('area.position', 'ASC')
      .addOrderBy('area.id', 'ASC')
      .addOrderBy('log.position', 'ASC')
      .addOrderBy('log.id', 'ASC')
      .getMany();
    return this.described(logs);
  }

  /** Logs as answered, with their fields and item counts. */
  private async described(logs: LifeLog[]): Promise<LifeLogResponseDto[]> {
    const ids = logs.map((log) => log.id);
    const fields = ids.length === 0 ? [] : await this.fieldRepository
      .createQueryBuilder('field')
      .where('field.log_id IN (:...ids)', { ids })
      .orderBy('field.position', 'ASC')
      .addOrderBy('field.id', 'ASC')
      .getMany();
    const counts = await this.itemCounts(ids);
    return logs.map((log) => toLifeLogResponse(log, fields.filter((field) => field.logId === log.id), counts.get(log.id) ?? 0));
  }

  /** One of the writer's logs, refused when its area is not theirs. */
  async findOwn(userId: number, id: number): Promise<LifeLog> {
    const log = await this.logRepository
      .createQueryBuilder('log')
      .innerJoin(LifeArea, 'area', 'area.id = log.area_id')
      .where('log.id = :id AND area.user_id = :userId', { id, userId })
      .getOne();
    if (!log) throw apiError(NotFoundException, 'LIFE_LOG_NOT_FOUND');
    return log;
  }

  /** A log with its first fields, last in the area's order. */
  async create(userId: number, areaId: number, dto: CreateLifeLogDto): Promise<LifeLogResponseDto> {
    const area = await this.areas.findOwn(userId, areaId);
    const drafts = (dto.fields ?? []).map((field) => ({ name: field.name, definition: resolveFieldDefinition(null, field) }));
    if (new Set(drafts.map((draft) => nameKey(draft.name))).size !== drafts.length) {
      throw apiError(ConflictException, 'LIFE_LOG_FIELD_NAME_TAKEN');
    }
    const [log, fields] = await withNameCheck('LIFE_LOG_NAME_TAKEN', () => this.logRepository.manager.transaction(async (manager) => {
      await lockList(manager, 'life_logs', area.id);
      const logs = manager.getRepository(LifeLog);
      if (await logs.count({ where: { areaId: area.id } }) >= LIFE_LOG_LIMIT) {
        throw apiError(BadRequestException, 'LIFE_LOG_LIMIT_REACHED', `Log limit reached (${LIFE_LOG_LIMIT})`);
      }
      const created = await logs.save(logs.create({
        areaId: area.id,
        name: dto.name,
        icon: dto.icon ?? null,
        position: await nextPosition(manager, 'life_logs', 'area_id', area.id),
        archivedAt: null,
      }));
      const repository = manager.getRepository(LifeLogField);
      const rows = await repository.save(drafts.map((draft, position) => repository.create({
        logId: created.id, name: draft.name, position, ...storedFieldDefinition(draft.definition),
      })));
      return [created, rows] as const;
    }));
    return toLifeLogResponse(log, fields, 0);
  }

  async update(userId: number, id: number, dto: UpdateLifeLogDto): Promise<LifeLogResponseDto> {
    const log = await this.findOwn(userId, id);
    if (dto.name !== undefined) log.name = dto.name;
    if (dto.icon !== undefined) log.icon = dto.icon;
    if (dto.archived !== undefined) log.archivedAt = dto.archived ? (log.archivedAt ?? new Date()) : null;
    const saved = await withNameCheck('LIFE_LOG_NAME_TAKEN', () => this.logRepository.save(log));
    return this.describe(saved);
  }

  /** Deletes the log with its fields and every item, unless it feeds a metric (`409 LIFE_LOG_FEEDS_METRIC`). */
  async delete(userId: number, id: number): Promise<{ success: boolean }> {
    const log = await this.findOwn(userId, id);
    await assertNotFeedingMetric(this.logRepository, [log.id], []);
    await this.logRepository.delete({ id: log.id });
    return { success: true };
  }

  /** A field added last to the log. */
  async createField(userId: number, logId: number, dto: CreateLifeLogFieldDto): Promise<LifeLogFieldResponseDto> {
    const log = await this.findOwn(userId, logId);
    const definition = resolveFieldDefinition(null, dto);
    const field = await withNameCheck('LIFE_LOG_FIELD_NAME_TAKEN', () => this.logRepository.manager.transaction(async (manager) => {
      await lockList(manager, 'life_log_fields', log.id);
      const repository = manager.getRepository(LifeLogField);
      if (await repository.count({ where: { logId: log.id } }) >= LIFE_LOG_FIELD_LIMIT) {
        throw apiError(BadRequestException, 'LIFE_LOG_FIELD_LIMIT_REACHED', `Field limit reached (${LIFE_LOG_FIELD_LIMIT})`);
      }
      return repository.save(repository.create({
        logId: log.id,
        name: dto.name,
        position: await nextPosition(manager, 'life_log_fields', 'log_id', log.id),
        ...storedFieldDefinition(definition),
      }));
    }));
    return toLifeLogFieldResponse(field);
  }

  async updateField(userId: number, id: number, dto: UpdateLifeLogFieldDto): Promise<LifeLogFieldResponseDto> {
    const field = await this.findOwnField(userId, id);
    const current = fieldDefinitionOf(field);
    const definition = resolveFieldDefinition(current, dto);
    if (await this.hasValues(field.id)) {
      if (definition.type !== current.type) throw apiError(ConflictException, 'LIFE_LOG_FIELD_HAS_VALUES');
      await this.assertValuesFit(field.id, definition);
    }
    // A metric sums this field: it stays a number or an amount
    if (!SUMMED_FIELD_TYPES.includes(definition.type)) await assertNotFeedingMetric(this.fieldRepository, [], [field.id]);
    if (dto.name !== undefined) field.name = dto.name;
    Object.assign(field, storedFieldDefinition(definition));
    return toLifeLogFieldResponse(await withNameCheck('LIFE_LOG_FIELD_NAME_TAKEN', () => this.fieldRepository.save(field)));
  }

  /** Deletes the field with every item's value for it, unless a metric sums it (`409 LIFE_LOG_FEEDS_METRIC`). */
  async deleteField(userId: number, id: number): Promise<{ success: boolean }> {
    const field = await this.findOwnField(userId, id);
    await assertNotFeedingMetric(this.fieldRepository, [], [field.id]);
    await this.fieldRepository.delete({ id: field.id });
    return { success: true };
  }

  /** One of the writer's log fields, refused when its log is not theirs. */
  async findOwnField(userId: number, id: number): Promise<LifeLogField> {
    const field = await this.fieldRepository
      .createQueryBuilder('field')
      .innerJoin(LifeLog, 'log', 'log.id = field.log_id')
      .innerJoin(LifeArea, 'area', 'area.id = log.area_id')
      .where('field.id = :id AND area.user_id = :userId', { id, userId })
      .getOne();
    if (!field) throw apiError(NotFoundException, 'LIFE_LOG_FIELD_NOT_FOUND');
    return field;
  }

  /** A log's fields in their order. */
  fieldsOf(logId: number, manager: EntityManager = this.logRepository.manager): Promise<LifeLogField[]> {
    return manager.getRepository(LifeLogField).find({ where: { logId }, order: { position: 'ASC', id: 'ASC' } });
  }

  /** The log as answered, with its fields and item count read again. */
  async describe(log: LifeLog): Promise<LifeLogResponseDto> {
    const [fields, counts] = await Promise.all([this.fieldsOf(log.id), this.itemCounts([log.id])]);
    return toLifeLogResponse(log, fields, counts.get(log.id) ?? 0);
  }

  private async itemCounts(logIds: number[]): Promise<Map<number, number>> {
    if (logIds.length === 0) return new Map();
    const rows = (await this.logRepository.query(
      'SELECT log_id AS "logId", COUNT(*)::int AS count FROM life_log_items WHERE log_id = ANY($1::int[]) GROUP BY log_id',
      [logIds],
    )) as { logId: number; count: number }[];
    return new Map(rows.map((row) => [row.logId, row.count]));
  }

  private async hasValues(fieldId: number): Promise<boolean> {
    return (await this.logRepository.query('SELECT 1 FROM life_log_item_values WHERE field_id = $1 LIMIT 1', [fieldId]) as unknown[]).length > 0;
  }

  /** Refuses a range that would leave a recorded number outside it, or options that leave out a recorded choice. */
  private async assertValuesFit(fieldId: number, definition: LifeLogFieldDefinition): Promise<void> {
    const [{ outside }] = (await this.logRepository.query(
      `SELECT COUNT(*)::int AS outside FROM life_log_item_values
        WHERE field_id = $1 AND (
          (number_value IS NOT NULL AND (($2::numeric IS NOT NULL AND number_value < $2::numeric) OR ($3::numeric IS NOT NULL AND number_value > $3::numeric)))
          OR (choice_value IS NOT NULL AND NOT choice_value = ANY($4::int[])))`,
      [fieldId, definition.minValue, definition.maxValue, definition.labels.map((option) => option.value)],
    )) as { outside: number }[];
    if (outside > 0) {
      throw apiError(ConflictException, 'LIFE_METRIC_VALUES_OUT_OF_RANGE', `${outside} value(s) fall outside this range or these options`);
    }
  }
}

export function storedFieldDefinition(definition: LifeLogFieldDefinition): Pick<LifeLogField, 'type' | 'minValue' | 'maxValue' | 'unit' | 'labels'> {
  return {
    type: definition.type,
    minValue: definition.minValue === null ? null : String(definition.minValue),
    maxValue: definition.maxValue === null ? null : String(definition.maxValue),
    unit: definition.unit,
    labels: definition.labels,
  };
}

export function toLifeLogFieldResponse(field: LifeLogField): LifeLogFieldResponseDto {
  return {
    id: field.id,
    logId: field.logId,
    name: field.name,
    type: field.type as LifeLogFieldResponseDto['type'],
    minValue: numberOf(field.minValue),
    maxValue: numberOf(field.maxValue),
    unit: field.unit,
    labels: field.labels ?? [],
    position: field.position,
  };
}

export function toLifeLogResponse(log: LifeLog, fields: LifeLogField[], itemCount: number): LifeLogResponseDto {
  return {
    id: log.id,
    areaId: log.areaId,
    name: log.name,
    icon: log.icon,
    position: log.position,
    archived: log.archivedAt !== null,
    itemCount,
    fields: fields.map(toLifeLogFieldResponse),
  };
}
