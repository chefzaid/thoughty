import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { apiError } from '@/common/errors';
import { LifeMetric, type LifeMetricFrequency, type LifeMetricType } from '@/database/entities';
import { ISO_DAY_OF, WritersCalendarService } from '@/modules/writers-calendar';
import type { CreateLifeMetricDto, UpdateLifeMetricDto } from './dto';
import { periodOfDaySql } from './life-counters';

/** What a log metric reads: its log, and the field it sums (none to count the items). */
export type LifeLogFeed = Pick<LifeMetric, 'logId' | 'logFieldId'>;

/** The feed of a metric that is not fed by a log: none. */
export const NO_LOG_FEED: LifeLogFeed = { logId: null, logFieldId: null };

/** Anything that runs SQL: a repository or an entity manager. */
interface SqlRunner {
  query(sql: string, parameters?: unknown[]): Promise<unknown>;
}

/** The field types a log metric sums. */
export const SUMMED_FIELD_TYPES: readonly string[] = ['number', 'money', 'duration'];

/**
 * The items of the log `m` feeds from, joined as `i`: those done or under way, by the day each began (as the log's
 * matrix places them); wishes, plans, items given up and items without a day feed nothing.
 */
const FED_ITEMS_SQL = `i.log_id = m.log_id AND i.status IN ('done', 'in_progress') AND i.occurred_on IS NOT NULL`;

/**
 * The feed a metric gets once `changes` apply to it (`current` for an existing one), checked: a log metric reads one of
 * the writer's logs, in any area (`404 LIFE_LOG_NOT_FOUND`), and sums a number or amount field of that log or counts its
 * items (`400 LIFE_LOG_FEED_INVALID`); another type reads none (`400 LIFE_LOG_FEED_INVALID`), and a metric that stops
 * being fed by a log lets it go. A log metric given another log, without a field, counts that log's items.
 */
export async function resolveLogFeed(
  runner: SqlRunner,
  userId: number,
  type: LifeMetricType,
  current: LifeLogFeed | null,
  changes: CreateLifeMetricDto | UpdateLifeMetricDto,
): Promise<LifeLogFeed> {
  if (type !== 'log') {
    if ((changes.logId ?? null) !== null || (changes.logFieldId ?? null) !== null) {
      throw apiError(BadRequestException, 'LIFE_LOG_FEED_INVALID', 'Only a log metric reads a log');
    }
    return NO_LOG_FEED;
  }
  const logId = changes.logId !== undefined ? changes.logId : (current?.logId ?? null);
  if (logId === null) throw apiError(BadRequestException, 'LIFE_LOG_FEED_INVALID', 'A log metric reads a log');
  const sameLog = current !== null && current.logId === logId;
  const logFieldId = changes.logFieldId !== undefined ? changes.logFieldId : (sameLog ? current.logFieldId : null);
  const [log] = (await runner.query(
    'SELECT l.id FROM life_logs l JOIN life_areas a ON a.id = l.area_id WHERE l.id = $1 AND a.user_id = $2',
    [logId, userId],
  )) as { id: number }[];
  if (!log) throw apiError(NotFoundException, 'LIFE_LOG_NOT_FOUND');
  if (logFieldId !== null) {
    const [field] = (await runner.query('SELECT type FROM life_log_fields WHERE id = $1 AND log_id = $2', [logFieldId, logId])) as { type: string }[];
    if (!field || !SUMMED_FIELD_TYPES.includes(field.type)) {
      throw apiError(BadRequestException, 'LIFE_LOG_FEED_INVALID', 'A log metric sums a number or amount field of its log');
    }
  }
  return { logId, logFieldId };
}

/**
 * Refuses to delete a log or a field that feeds a metric, or to give such a field a type it cannot be summed as (`409
 * LIFE_LOG_FEEDS_METRIC`, naming the metrics); `logIds` and `fieldIds` say which (either may be empty).
 */
export async function assertNotFeedingMetric(runner: SqlRunner, logIds: readonly number[], fieldIds: readonly number[]): Promise<void> {
  const rows = (await runner.query(
    `SELECT name FROM life_metrics WHERE log_id = ANY($1::int[]) OR log_field_id = ANY($2::int[]) ORDER BY area_id, position, id`,
    [logIds, fieldIds],
  )) as { name: string }[];
  if (rows.length > 0) {
    throw apiError(ConflictException, 'LIFE_LOG_FEEDS_METRIC', `Fed to ${rows.map((row) => row.name).join(', ')}`);
  }
}

/**
 * Log metrics (ADR 0029 › Log-fed metrics): a log metric's value for a period is how many items of its log began in it,
 * or the sum of a number or amount field over them, counting the items done or under way. Only a period holding such an
 * item (with an amount, for a sum) is fed; another takes a value typed by hand, kept as any value (a year before the log).
 */
@Injectable()
export class LifeLogFeedsService {
  constructor(
    @InjectRepository(LifeMetric)
    private readonly metricRepository: Repository<LifeMetric>,
    private readonly calendar: WritersCalendarService,
  ) {}

  /**
   * The fed periods of the writer's log metrics (`metricIds`, already checked as theirs), by metric: each period's first
   * day (`YYYY-MM-DD`) and its count or sum (up to 6 decimals).
   */
  async sums(userId: number, metricIds: readonly number[]): Promise<Map<number, Map<string, number>>> {
    const sums = new Map<number, Map<string, number>>();
    if (metricIds.length === 0) return sums;
    const { weekStart } = await this.calendar.effective(userId);
    const rows = (await this.metricRepository.query(
      `SELECT m.id AS "metricId", to_char(${periodOfDaySql('m.frequency', 'i.occurred_on', '$2')}, 'YYYY-MM-DD') AS "periodStart",
              CASE WHEN m.log_field_id IS NULL THEN COUNT(*)::numeric ELSE ROUND(SUM(v.number_value), 6) END AS total
         FROM life_metrics m
         JOIN life_log_items i ON ${FED_ITEMS_SQL}
         LEFT JOIN life_log_item_values v ON v.item_id = i.id AND v.field_id = m.log_field_id
        WHERE m.id = ANY($1::int[]) AND m.type = 'log'
        GROUP BY m.id, 2
       HAVING m.log_field_id IS NULL OR COUNT(v.number_value) > 0`,
      [metricIds, ISO_DAY_OF[weekStart]],
    )) as { metricId: number; periodStart: string; total: string }[];
    for (const row of rows) {
      const own = sums.get(row.metricId) ?? new Map<string, number>();
      own.set(row.periodStart, Number(row.total));
      sums.set(row.metricId, own);
    }
    return sums;
  }

  /** Whether the log metric's period of `frequency` starting on `periodStart` is fed by its log, so it takes no value typed. */
  async isFed(userId: number, metric: Pick<LifeMetric, 'id'> & { frequency: LifeMetricFrequency }, periodStart: string): Promise<boolean> {
    const { weekStart } = await this.calendar.effective(userId);
    const [{ fed }] = (await this.metricRepository.query(
      `SELECT EXISTS (
         SELECT 1 FROM life_metrics m
           JOIN life_log_items i ON ${FED_ITEMS_SQL}
           LEFT JOIN life_log_item_values v ON v.item_id = i.id AND v.field_id = m.log_field_id
          WHERE m.id = $1 AND ${periodOfDaySql('$2::text', 'i.occurred_on', '$4')} = $3::date
            AND (m.log_field_id IS NULL OR v.number_value IS NOT NULL)
       ) AS fed`,
      [metric.id, metric.frequency, periodStart, ISO_DAY_OF[weekStart]],
    )) as { fed: boolean }[];
    return fed;
  }
}
