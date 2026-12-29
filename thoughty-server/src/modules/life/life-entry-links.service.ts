import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { apiError } from '@/common/errors';
import { LifeEntryLink, type LifeMetricFrequency } from '@/database/entities';
import { CreateLifeAreaEntryLinkDto, CreateLifeEntryLinkDto, LIFE_ENTRY_LINK_LIMIT, LifeEntryLinkListResponseDto, LifeEntryLinkResponseDto } from './dto';
import { LifeAreasService } from './life-areas.service';
import { LifeLogItemsService } from './life-log-items.service';
import { LifeLogsService } from './life-logs.service';
import { LifeMetricsService } from './life-metrics.service';
import { periodNameOf, periodStartOf } from './life-periods';
import { lockList } from './life-writes';
import { WritersCalendarService } from '@/modules/writers-calendar';

interface LinkRow {
  id: number;
  entryId: number;
  entryDate: string;
  entryTitle: string | null;
  metricId: number | null;
  metricName: string | null;
  frequency: LifeMetricFrequency | null;
  periodStart: string | null;
  logItemId: number | null;
  logItemTitle: string | null;
  logId: number | null;
  logName: string | null;
  areaId: number;
  areaName: string;
  areaIcon: string | null;
}

/**
 * The writer's links: a link `l` with its metric (a note on a value) or its log item and log, its area and its entry, the
 * entry's title left out while it is a sealed time capsule. The caller adds the conditions after `WHERE` (`$1` is the
 * writer).
 */
const LINKS_SQL = `
  SELECT l.id, l.entry_id AS "entryId", to_char(e.date, 'YYYY-MM-DD') AS "entryDate",
         CASE WHEN e.sealed_until IS NULL THEN e.title END AS "entryTitle",
         l.metric_id AS "metricId", m.name AS "metricName", COALESCE(m.frequency, l.frequency) AS frequency,
         to_char(l.period_start, 'YYYY-MM-DD') AS "periodStart",
         l.log_item_id AS "logItemId", i.title AS "logItemTitle", g.id AS "logId", g.name AS "logName",
         a.id AS "areaId", a.name AS "areaName", a.icon AS "areaIcon"
    FROM life_entry_links l
    LEFT JOIN life_metrics m ON m.id = l.metric_id
    LEFT JOIN life_log_items i ON i.id = l.log_item_id
    LEFT JOIN life_logs g ON g.id = i.log_id
    JOIN life_areas a ON a.id = COALESCE(l.area_id, m.area_id, g.area_id)
    JOIN entries e ON e.id = l.entry_id
   WHERE a.user_id = $1 AND e.user_id = $1 AND e.deleted_at IS NULL`;
const LINK_ORDER = 'ORDER BY l.period_start DESC NULLS LAST, e.date DESC, l.id DESC';

/**
 * Journal entries written about a period of a metric (notes on its values, ADR 0029 › Links and check-ins) or about a log
 * item (slice 8). The entry stays the place for the words, with its diary's privacy and lock; a link only says what it is
 * about, and goes with either side. Only the writer's own entries, metrics and items link; an archived metric keeps its
 * notes as they are, and an archived log its items' entries.
 */
@Injectable()
export class LifeEntryLinksService {
  constructor(
    @InjectRepository(LifeEntryLink)
    private readonly linkRepository: Repository<LifeEntryLink>,
    private readonly areas: LifeAreasService,
    private readonly metrics: LifeMetricsService,
    private readonly items: LifeLogItemsService,
    private readonly logs: LifeLogsService,
    private readonly calendar: WritersCalendarService,
  ) {}

  /** Every link of the writer's, the latest period first; entries in the recycle bin are left out until restored. */
  async list(userId: number): Promise<LifeEntryLinkListResponseDto> {
    return { links: await this.linksOf(userId, null) };
  }

  /** The links of some metrics only (the check-in's), in periods starting on or after `since`; null for every link. */
  async linksOf(userId: number, scope: { metricIds: readonly number[]; since: string } | null): Promise<LifeEntryLinkResponseDto[]> {
    if (scope?.metricIds.length === 0) return [];
    const rows = (await this.linkRepository.query(
      `${LINKS_SQL}${scope ? ' AND l.metric_id = ANY($2::int[]) AND l.period_start >= $3::date' : ''} ${LINK_ORDER}`,
      scope ? [userId, scope.metricIds, scope.since] : [userId],
    )) as LinkRow[];
    return rows.map(toLinkResponse);
  }

  /**
   * Links one of the writer's entries to a period of one of their metrics. Linking it again changes nothing. A value
   * holds at most `LIFE_ENTRY_LINK_LIMIT` entries, and an entry is about as many values and items at most
   * (`400 LIFE_ENTRY_LINK_LIMIT_REACHED`).
   */
  async link(userId: number, metricId: number, dto: CreateLifeEntryLinkDto): Promise<LifeEntryLinkResponseDto> {
    const metric = await this.metrics.findOwn(userId, metricId);
    const periodStart = periodStartOf(metric.frequency, dto.period, (await this.calendar.effective(userId)).weekStart);
    if (metric.archivedAt !== null) throw apiError(ConflictException, 'LIFE_METRIC_ARCHIVED');
    return this.save(userId, dto.entryId, { metricId: metric.id, periodStart, logItemId: null, areaId: null, frequency: null });
  }

  /**
   * Links one of the writer's entries to a period of one of their areas as a whole (not tied to one metric). Linking
   * it again changes nothing; each area period holds at most `LIFE_ENTRY_LINK_LIMIT` entries.
   */
  async linkArea(userId: number, areaId: number, dto: CreateLifeAreaEntryLinkDto): Promise<LifeEntryLinkResponseDto> {
    const area = await this.areas.findOwn(userId, areaId);
    const periodStart = periodStartOf(dto.frequency, dto.period, (await this.calendar.effective(userId)).weekStart);
    return this.save(userId, dto.entryId, { metricId: null, periodStart, logItemId: null, areaId: area.id, frequency: dto.frequency });
  }

  /**
   * Links one of the writer's entries to one of their log items (a trip, a book), as an entry about it. Linking it again
   * changes nothing; an item holds at most `LIFE_ENTRY_LINK_LIMIT` entries, an entry is about as many values and items
   * at most, and an archived log keeps its items' entries as they are (`409 LIFE_LOG_ARCHIVED`).
   */
  async linkItem(userId: number, itemId: number, entryId: number): Promise<LifeEntryLinkResponseDto> {
    const item = await this.items.findOwn(userId, itemId);
    const log = await this.logs.findOwn(userId, item.logId);
    if (log.archivedAt !== null) throw apiError(ConflictException, 'LIFE_LOG_ARCHIVED');
    return this.save(userId, entryId, { metricId: null, periodStart: null, logItemId: item.id, areaId: null, frequency: null });
  }

  /** Saves a link of the entry to `target` (a metric's period, an area's period, or an item) once, under lock & limits. */
  private async save(
    userId: number,
    entryId: number,
    target: Pick<LifeEntryLink, 'metricId' | 'periodStart' | 'logItemId' | 'areaId' | 'frequency'>,
  ): Promise<LifeEntryLinkResponseDto> {
    const entry = (await this.linkRepository.query(
      'SELECT id FROM entries WHERE id = $1 AND user_id = $2 AND deleted_at IS NULL',
      [entryId, userId],
    )) as { id: number }[];
    if (entry.length === 0) throw apiError(NotFoundException, 'ENTRY_NOT_FOUND');

    const id = await this.linkRepository.manager.transaction(async (manager) => {
      // One lock per writer: both limits are counted under it
      await lockList(manager, 'life_entry_links', userId);
      const repository = manager.getRepository(LifeEntryLink);
      let existingWhere: Record<string, unknown>;
      if (target.logItemId !== null) {
        existingWhere = { logItemId: target.logItemId, entryId };
      } else if (target.areaId !== null) {
        existingWhere = { areaId: target.areaId, frequency: target.frequency, periodStart: target.periodStart, entryId };
      } else {
        existingWhere = { metricId: target.metricId ?? undefined, periodStart: target.periodStart ?? undefined, entryId };
      }
      const existing = await repository.findOne({ where: existingWhere });
      if (existing) return existing.id;
      const [{ forTarget, forEntry }] = (await manager.query(
        `SELECT (SELECT COUNT(*) FROM life_entry_links
                  WHERE ($1::int IS NOT NULL AND metric_id = $1 AND period_start = $2::date)
                     OR ($3::int IS NOT NULL AND log_item_id = $3)
                     OR ($4::int IS NOT NULL AND area_id = $4 AND frequency = $5 AND period_start = $2::date))::int AS "forTarget",
                (SELECT COUNT(*) FROM life_entry_links WHERE entry_id = $6)::int AS "forEntry"`,
        [target.metricId, target.periodStart, target.logItemId, target.areaId, target.frequency, entryId],
      )) as { forTarget: number; forEntry: number }[];
      if (forTarget >= LIFE_ENTRY_LINK_LIMIT || forEntry >= LIFE_ENTRY_LINK_LIMIT) {
        throw apiError(BadRequestException, 'LIFE_ENTRY_LINK_LIMIT_REACHED', `At most ${LIFE_ENTRY_LINK_LIMIT} notes per value, period or item, and links per entry`);
      }
      return (await repository.save(repository.create({ entryId, ...target }))).id;
    });
    const [row] = (await this.linkRepository.query(`${LINKS_SQL} AND l.id = $2`, [userId, id])) as LinkRow[];
    return toLinkResponse(row);
  }

  /** Takes the link away; the entry stays as it is. */
  async unlink(userId: number, id: number): Promise<{ success: boolean }> {
    const removed = (await this.linkRepository.query(
      `WITH removed AS (
         DELETE FROM life_entry_links l
          WHERE l.id = $1 AND EXISTS (
            SELECT 1 FROM life_areas a
             WHERE a.user_id = $2 AND a.id IN (
               l.area_id,
               (SELECT m.area_id FROM life_metrics m WHERE m.id = l.metric_id),
               (SELECT g.area_id FROM life_log_items i JOIN life_logs g ON g.id = i.log_id WHERE i.id = l.log_item_id)))
          RETURNING l.id
       )
       SELECT id FROM removed`,
      [id, userId],
    )) as { id: number }[];
    if (removed.length === 0) throw apiError(NotFoundException, 'LIFE_ENTRY_LINK_NOT_FOUND');
    return { success: true };
  }
}

function toLinkResponse(row: LinkRow): LifeEntryLinkResponseDto {
  return {
    id: row.id,
    entryId: row.entryId,
    entryDate: row.entryDate,
    entryTitle: row.entryTitle,
    metricId: row.metricId,
    metricName: row.metricName,
    frequency: row.frequency,
    period: row.frequency !== null && row.periodStart !== null ? periodNameOf(row.frequency, row.periodStart) : null,
    logItemId: row.logItemId,
    logItemTitle: row.logItemTitle,
    logId: row.logId,
    logName: row.logName,
    areaId: row.areaId,
    areaName: row.areaName,
    areaIcon: row.areaIcon,
  };
}
