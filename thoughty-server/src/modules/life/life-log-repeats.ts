import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { EntityManager, Repository } from 'typeorm';
import { LifeLogItem, type LifeLogRepeat } from '@/database/entities';
import { addDays, DEFAULT_TIME_ZONE } from '@/modules/writers-calendar/writers-calendar';
import { LIFE_LOG_ITEM_LIMIT } from './dto';
import { lockList } from './life-writes';

/** The most copies of one item added in one run; the next run adds the rest. */
export const LIFE_REPEAT_RUN_LIMIT = 500;

/** What decides an item's copies. */
export interface RepeatingItem {
  occurredOn: string;
  endedOn: string | null;
  repeatEvery: LifeLogRepeat;
  repeatUntil: string | null;
  repeatedOn: string | null;
}

const DAY_MS = 86_400_000;
const pad = (value: number) => String(value).padStart(2, '0');

/**
 * The day an item falls on `times` repeats after `day`: a week adds seven days; a month or a year keeps the day of the
 * month, the last day of a shorter month standing in (a 31 January monthly item falls on 28 February, then 31 March).
 */
export function repeatDay(day: string, every: LifeLogRepeat, times: number): string {
  if (every === 'week') return addDays(day, 7 * times);
  const [year, month, date] = day.split('-').map(Number) as [number, number, number];
  const index = year * 12 + month - 1 + (every === 'year' ? 12 : 1) * times;
  const [toYear, toMonth] = [Math.floor(index / 12), (index % 12) + 1];
  const last = new Date(Date.UTC(toYear, toMonth, 0)).getUTCDate();
  return `${toYear}-${pad(toMonth)}-${pad(Math.min(date, last))}`;
}

/** The days an item's next copies fall on: after its last copy (or itself), up to `today` and its last day, at most `limit`. */
export function dueRepeatDays(item: RepeatingItem, today: string, limit: number): string[] {
  const end = item.repeatUntil !== null && item.repeatUntil < today ? item.repeatUntil : today;
  const after = item.repeatedOn ?? item.occurredOn;
  const days: string[] = [];
  for (let times = 1; days.length < limit; times += 1) {
    const day = repeatDay(item.occurredOn, item.repeatEvery, times);
    if (day > end) break;
    if (day > after) days.push(day);
  }
  return days;
}

const ITEM_COLUMNS = `i.id, i.log_id AS "logId", to_char(i.occurred_on, 'YYYY-MM-DD') AS "occurredOn", to_char(i.ended_on, 'YYYY-MM-DD') AS "endedOn",
       i.repeat_every AS "repeatEvery", to_char(i.repeat_until, 'YYYY-MM-DD') AS "repeatUntil", to_char(i.repeated_on, 'YYYY-MM-DD') AS "repeatedOn"`;

interface DueRow {
  id: number;
  logId: number;
  today: string;
}

/**
 * Repeating log items (ADR 0029 › Logs): an item that comes back every week, month or year gets a copy, with its title,
 * status, length, tags and fields, on each day it falls on up to the writer's today (in their time zone) and its last day.
 * The item keeps the rule and the day of its last copy, so a copy the writer deletes or changes stays as they left it.
 * Archived logs wait. Copies stop at the log's item limit. Run after an item is saved and by the background worker.
 */
@Injectable()
export class LifeLogRepeatsService {
  constructor(
    @InjectRepository(LifeLogItem)
    private readonly itemRepository: Repository<LifeLogItem>,
  ) {}

  /** Adds the copies due: of one log's items, or of every writer's; how many were added. */
  async fillDue(logId: number | null = null): Promise<number> {
    const rows = (await this.itemRepository.query(
      `SELECT i.id, i.log_id AS "logId",
              to_char((now() AT TIME ZONE COALESCE(u.time_zone, u.device_time_zone, $2))::date, 'YYYY-MM-DD') AS today
         FROM life_log_items i
         JOIN life_logs l ON l.id = i.log_id AND l.archived_at IS NULL
         JOIN life_areas a ON a.id = l.area_id
         JOIN users u ON u.id = a.user_id
        WHERE i.repeat_every IS NOT NULL AND ($1::int IS NULL OR i.log_id = $1)
        ORDER BY i.id`,
      [logId, DEFAULT_TIME_ZONE],
    )) as DueRow[];
    // One item at a time, each in its own transaction under its log's lock
    return rows.reduce<Promise<number>>(async (added, row) => (await added) + (await this.fillItem(row)), Promise.resolve(0));
  }

  private fillItem(row: DueRow): Promise<number> {
    return this.itemRepository.manager.transaction(async (manager) => {
      await lockList(manager, 'life_log_items', row.logId);
      const [item] = (await manager.query(`SELECT ${ITEM_COLUMNS} FROM life_log_items i WHERE i.id = $1 AND i.repeat_every IS NOT NULL`, [row.id])) as (RepeatingItem & { id: number })[];
      if (!item) return 0;
      const [{ count }] = (await manager.query('SELECT COUNT(*)::int AS count FROM life_log_items WHERE log_id = $1', [row.logId])) as { count: number }[];
      const days = dueRepeatDays(item, row.today, Math.min(LIFE_REPEAT_RUN_LIMIT, LIFE_LOG_ITEM_LIMIT - count));
      if (days.length === 0) return 0;
      await addCopies(manager, item, days);
      return days.length;
    });
  }
}

/** Adds the copies of an item on `days`, each lasting as long as it does and with its fields, and keeps the last day. */
async function addCopies(manager: EntityManager, item: RepeatingItem & { id: number }, days: readonly string[]): Promise<void> {
  const span = item.endedOn === null ? null : Math.round((Date.parse(item.endedOn) - Date.parse(item.occurredOn)) / DAY_MS);
  const copies = days.map((day) => ({ day, ended: span === null ? null : addDays(day, span) }));
  const added = (await manager.query(
    `INSERT INTO life_log_items (log_id, title, status, occurred_on, ended_on, tags)
     SELECT i.log_id, i.title, i.status, c.day, c.ended, i.tags
       FROM life_log_items i CROSS JOIN jsonb_to_recordset($2::jsonb) AS c(day date, ended date)
      WHERE i.id = $1
     RETURNING id`,
    [item.id, JSON.stringify(copies)],
  )) as { id: number }[];
  await manager.query(
    `INSERT INTO life_log_item_values (item_id, field_id, number_value, choice_value, text_value, date_value)
     SELECT copy.id, v.field_id, v.number_value, v.choice_value, v.text_value, v.date_value
       FROM life_log_item_values v CROSS JOIN unnest($2::int[]) AS copy(id)
      WHERE v.item_id = $1`,
    [item.id, added.map((copy) => copy.id)],
  );
  await manager.query('UPDATE life_log_items SET repeated_on = $2 WHERE id = $1', [item.id, days.at(-1)]);
}
