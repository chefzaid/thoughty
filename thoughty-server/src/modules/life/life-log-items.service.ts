import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { apiError } from '@/common/errors';
import { sanitizeString } from '@/common/utils';
import { LifeArea, LifeLog, LifeLogField, LifeLogItem } from '@/database/entities';
import {
  CreateLifeLogItemDto,
  LIFE_LOG_ITEM_LIMIT,
  LifeLogItemListResponseDto,
  LifeLogItemResponseDto,
  LifeLogItemValueDto,
  LifeLogItemValueInputDto,
  UpdateLifeLogItemDto,
} from './dto';
import { assertLifeDates } from './life-dates';
import { fieldDefinitionOf, storedLogValue, type StoredLogValue } from './life-log-fields';
import { LifeLogRepeatsService } from './life-log-repeats';
import { LifeLogsService } from './life-logs.service';
import { lockList } from './life-writes';

interface StoredValueRow extends StoredLogValue {
  itemId: number;
  fieldId: number;
}

/** A value to write: the field's id, and its columns, or null to leave the field empty. */
interface ValueWrite {
  fieldId: number;
  stored: StoredLogValue | null;
}

const VALUE_COLUMNS = `v.item_id AS "itemId", v.field_id AS "fieldId", v.number_value AS "numberValue", v.choice_value AS "choiceValue",
       v.text_value AS "textValue", to_char(v.date_value, 'YYYY-MM-DD') AS "dateValue"`;

/**
 * The items of the writer's logs (ADR 0029 › Logs): a title, a status, an optional day it happened (and ended), and a
 * value for each field it fills, checked against the field (`400 LIFE_LOG_VALUE_INVALID`). An archived log keeps its
 * items as they are (`409 LIFE_LOG_ARCHIVED`). An item may repeat every week, month or year: once saved, the copies
 * already due are added (`LifeLogRepeatsService`).
 */
@Injectable()
export class LifeLogItemsService {
  constructor(
    @InjectRepository(LifeLogItem)
    private readonly itemRepository: Repository<LifeLogItem>,
    private readonly logs: LifeLogsService,
  ) {}

  /** Every item of the log, the latest day first, then those without a day by title. */
  async list(userId: number, logId: number): Promise<LifeLogItemListResponseDto> {
    const log = await this.logs.findOwn(userId, logId);
    const items = await this.itemRepository
      .createQueryBuilder('item')
      .where('item.log_id = :logId', { logId: log.id })
      .orderBy('item.occurred_on', 'DESC', 'NULLS LAST')
      .addOrderBy('LOWER(item.title)', 'ASC')
      .addOrderBy('item.id', 'ASC')
      .getMany();
    const values = (await this.itemRepository.query(
      `SELECT ${VALUE_COLUMNS} FROM life_log_item_values v JOIN life_log_fields f ON f.id = v.field_id
        WHERE f.log_id = $1 ORDER BY f.position, f.id`,
      [log.id],
    )) as StoredValueRow[];
    const byItem = new Map<number, LifeLogItemValueDto[]>();
    for (const row of values) byItem.set(row.itemId, [...(byItem.get(row.itemId) ?? []), toValueResponse(row)]);
    return { items: items.map((item) => toLifeLogItemResponse(item, byItem.get(item.id) ?? [])) };
  }

  async create(userId: number, logId: number, dto: CreateLifeLogItemDto): Promise<LifeLogItemResponseDto> {
    const log = await this.writableLog(userId, logId);
    const occurredOn = dto.occurredOn ?? null;
    const endedOn = dto.endedOn ?? null;
    const repeat = { repeatEvery: dto.repeatEvery ?? null, repeatUntil: dto.repeatUntil ?? null };
    assertItemDates(occurredOn, endedOn, repeat);
    const writes = this.valueWrites(await this.logs.fieldsOf(log.id), dto.values ?? []);
    const item = await this.itemRepository.manager.transaction(async (manager) => {
      await lockList(manager, 'life_log_items', log.id);
      const repository = manager.getRepository(LifeLogItem);
      if (await repository.count({ where: { logId: log.id } }) >= LIFE_LOG_ITEM_LIMIT) {
        throw apiError(BadRequestException, 'LIFE_LOG_ITEM_LIMIT_REACHED', `Item limit reached (${LIFE_LOG_ITEM_LIMIT})`);
      }
      const created = await repository.save(repository.create({ logId: log.id, title: dto.title, status: dto.status ?? 'done', occurredOn, endedOn, tags: itemTags(dto.tags ?? []), ...repeat }));
      await writeValues(manager, created.id, writes);
      return created;
    });
    await this.addRepeats(item);
    return this.describe(item);
  }

  /** Changes what is given; the values sent replace those fields' (one with none clears it), the others stay. */
  async update(userId: number, id: number, dto: UpdateLifeLogItemDto): Promise<LifeLogItemResponseDto> {
    const item = await this.findOwn(userId, id);
    await this.writableLog(userId, item.logId);
    const occurredOn = dto.occurredOn !== undefined ? dto.occurredOn : item.occurredOn;
    const endedOn = dto.endedOn !== undefined ? dto.endedOn : item.endedOn;
    const repeatEvery = dto.repeatEvery !== undefined ? dto.repeatEvery : item.repeatEvery;
    const repeatUntil = dto.repeatUntil !== undefined ? dto.repeatUntil : item.repeatUntil;
    // Turning the repeat off ends it: its last day goes with it
    const repeat = { repeatEvery: repeatEvery ?? null, repeatUntil: repeatEvery ? repeatUntil ?? null : null };
    assertItemDates(occurredOn ?? null, endedOn ?? null, repeat);
    const writes = this.valueWrites(await this.logs.fieldsOf(item.logId), dto.values ?? []);
    if (dto.title !== undefined) item.title = dto.title;
    if (dto.status !== undefined) item.status = dto.status;
    if (dto.tags !== undefined) item.tags = itemTags(dto.tags);
    Object.assign(item, { occurredOn: occurredOn ?? null, endedOn: endedOn ?? null, ...repeat });
    const saved = await this.itemRepository.manager.transaction(async (manager) => {
      const updated = await manager.getRepository(LifeLogItem).save(item);
      await writeValues(manager, updated.id, writes);
      return updated;
    });
    await this.addRepeats(saved);
    return this.describe(saved);
  }

  async delete(userId: number, id: number): Promise<{ success: boolean }> {
    const item = await this.findOwn(userId, id);
    await this.writableLog(userId, item.logId);
    await this.itemRepository.delete({ id: item.id });
    return { success: true };
  }

  /** One of the writer's log items, refused when its log is not theirs. */
  async findOwn(userId: number, id: number): Promise<LifeLogItem> {
    const item = await this.itemRepository
      .createQueryBuilder('item')
      .innerJoin(LifeLog, 'log', 'log.id = item.log_id')
      .innerJoin(LifeArea, 'area', 'area.id = log.area_id')
      .where('item.id = :id AND area.user_id = :userId', { id, userId })
      .getOne();
    if (!item) throw apiError(NotFoundException, 'LIFE_LOG_ITEM_NOT_FOUND');
    return item;
  }

  /** Adds the copies a repeating item already has due, as the background worker would later. */
  private async addRepeats(item: LifeLogItem): Promise<void> {
    if (item.repeatEvery) await new LifeLogRepeatsService(this.itemRepository).fillDue(item.logId);
  }

  private async writableLog(userId: number, logId: number): Promise<LifeLog> {
    const log = await this.logs.findOwn(userId, logId);
    if (log.archivedAt !== null) throw apiError(ConflictException, 'LIFE_LOG_ARCHIVED');
    return log;
  }

  /**
   * The values to write, each checked against its field: a field of another log is `404 LIFE_LOG_FIELD_NOT_FOUND`, a
   * field sent twice `400 VALIDATION_FAILED`.
   */
  private valueWrites(fields: LifeLogField[], inputs: LifeLogItemValueInputDto[]): ValueWrite[] {
    const byId = new Map(fields.map((field) => [field.id, field]));
    if (new Set(inputs.map((input) => input.fieldId)).size !== inputs.length) {
      throw apiError(BadRequestException, 'VALIDATION_FAILED', 'Each field is sent once');
    }
    return inputs.map((input) => {
      const field = byId.get(input.fieldId);
      if (!field) throw apiError(NotFoundException, 'LIFE_LOG_FIELD_NOT_FOUND');
      return { fieldId: field.id, stored: storedLogValue(fieldDefinitionOf(field), input) };
    });
  }

  private async describe(item: LifeLogItem): Promise<LifeLogItemResponseDto> {
    const rows = (await this.itemRepository.query(
      `SELECT ${VALUE_COLUMNS} FROM life_log_item_values v JOIN life_log_fields f ON f.id = v.field_id
        WHERE v.item_id = $1 ORDER BY f.position, f.id`,
      [item.id],
    )) as StoredValueRow[];
    return toLifeLogItemResponse(item, rows.map(toValueResponse));
  }
}

/** Tags as an item keeps them: as an entry's, trimmed, cleaned, at most 50 characters each, each once, 20 at most. */
export function itemTags(raw: readonly string[]): string[] {
  return [...new Set(raw.map((tag) => sanitizeString(tag.trim()).substring(0, 50)).filter(Boolean))].slice(0, 20);
}

/**
 * An end needs a start and comes after it, and both fall between 1900 and 2100; a repeat needs the day it happened, and
 * its last day comes after it (`400 LIFE_DATES_INVALID`).
 */
function assertItemDates(occurredOn: string | null, endedOn: string | null, repeat: Pick<LifeLogItem, 'repeatEvery' | 'repeatUntil'> = { repeatEvery: null, repeatUntil: null }): void {
  if (endedOn !== null && occurredOn === null) throw apiError(BadRequestException, 'LIFE_DATES_INVALID');
  if (repeat.repeatEvery !== null && occurredOn === null) throw apiError(BadRequestException, 'LIFE_DATES_INVALID', 'A repeating item needs the day it happened');
  if (repeat.repeatUntil !== null && (repeat.repeatEvery === null || occurredOn === null || repeat.repeatUntil < occurredOn)) {
    throw apiError(BadRequestException, 'LIFE_DATES_INVALID', 'A repeat ends after the item’s day');
  }
  assertLifeDates({ startsOn: occurredOn, endsOn: endedOn });
  if (repeat.repeatUntil !== null) assertLifeDates({ startsOn: occurredOn, endsOn: repeat.repeatUntil });
}

async function writeValues(manager: EntityManager, itemId: number, writes: ValueWrite[]): Promise<void> {
  for (const { fieldId, stored } of writes) {
    if (stored === null) {
      await manager.query('DELETE FROM life_log_item_values WHERE item_id = $1 AND field_id = $2', [itemId, fieldId]);
      continue;
    }
    await manager.query(
      `INSERT INTO life_log_item_values (item_id, field_id, number_value, choice_value, text_value, date_value)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (item_id, field_id) DO UPDATE SET number_value = EXCLUDED.number_value, choice_value = EXCLUDED.choice_value,
         text_value = EXCLUDED.text_value, date_value = EXCLUDED.date_value`,
      [itemId, fieldId, stored.numberValue, stored.choiceValue, stored.textValue, stored.dateValue],
    );
  }
}

function toValueResponse(row: StoredValueRow): LifeLogItemValueDto {
  return {
    fieldId: row.fieldId,
    value: row.choiceValue ?? (row.numberValue === null ? null : Number(row.numberValue)),
    text: row.textValue,
    date: row.dateValue,
  };
}

export function toLifeLogItemResponse(item: LifeLogItem, values: LifeLogItemValueDto[]): LifeLogItemResponseDto {
  return {
    id: item.id,
    logId: item.logId,
    title: item.title,
    status: item.status,
    occurredOn: item.occurredOn ?? null,
    endedOn: item.endedOn ?? null,
    repeatEvery: item.repeatEvery ?? null,
    repeatUntil: item.repeatUntil ?? null,
    tags: item.tags ?? [],
    values,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
  };
}
