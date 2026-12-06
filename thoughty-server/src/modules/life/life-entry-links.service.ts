import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { apiError } from '@/common/errors';
import { LifeEntryLink, type LifeMetricFrequency } from '@/database/entities';
import { CreateLifeEntryLinkDto, LIFE_ENTRY_LINK_LIMIT, LifeEntryLinkListResponseDto, LifeEntryLinkResponseDto } from './dto';
import { LifeMetricsService } from './life-metrics.service';
import { periodNameOf, periodStartOf } from './life-periods';
import { lockList } from './life-writes';

interface LinkRow {
  id: number;
  entryId: number;
  entryDate: string;
  entryTitle: string | null;
  metricId: number;
  metricName: string;
  frequency: LifeMetricFrequency;
  periodStart: string;
  areaId: number;
  areaName: string;
  areaIcon: string | null;
}

/**
 * The writer's links between a link `l` and its metric, area and entry, the entry's title left out while it is a sealed
 * time capsule. The caller adds the conditions after `WHERE` (`$1` is the writer).
 */
const LINKS_SQL = `
  SELECT l.id, l.entry_id AS "entryId", to_char(e.date, 'YYYY-MM-DD') AS "entryDate",
         CASE WHEN e.sealed_until IS NULL THEN e.title END AS "entryTitle",
         l.metric_id AS "metricId", m.name AS "metricName", m.frequency, to_char(l.period_start, 'YYYY-MM-DD') AS "periodStart",
         a.id AS "areaId", a.name AS "areaName", a.icon AS "areaIcon"
    FROM life_entry_links l
    JOIN life_metrics m ON m.id = l.metric_id
    JOIN life_areas a ON a.id = m.area_id
    JOIN entries e ON e.id = l.entry_id
   WHERE a.user_id = $1 AND e.user_id = $1 AND e.deleted_at IS NULL`;
const LINK_ORDER = 'ORDER BY l.period_start DESC, e.date DESC, l.id DESC';

/**
 * Journal entries written about a period of a metric: notes on its values (ADR 0029 › Links and check-ins). The entry
 * stays the place for the words, with its diary's privacy and lock; a link only says which value it is about, and goes
 * with either side. Only the writer's own entries and metrics link, and an archived metric keeps its notes as they are.
 */
@Injectable()
export class LifeEntryLinksService {
  constructor(
    @InjectRepository(LifeEntryLink)
    private readonly linkRepository: Repository<LifeEntryLink>,
    private readonly metrics: LifeMetricsService,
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
   * holds at most `LIFE_ENTRY_LINK_LIMIT` entries, and an entry is about as many values at most
   * (`400 LIFE_ENTRY_LINK_LIMIT_REACHED`).
   */
  async link(userId: number, metricId: number, dto: CreateLifeEntryLinkDto): Promise<LifeEntryLinkResponseDto> {
    const metric = await this.metrics.findOwn(userId, metricId);
    const periodStart = periodStartOf(metric.frequency, dto.period);
    if (metric.archivedAt !== null) throw apiError(ConflictException, 'LIFE_METRIC_ARCHIVED');
    const entry = (await this.linkRepository.query(
      'SELECT id FROM entries WHERE id = $1 AND user_id = $2 AND deleted_at IS NULL',
      [dto.entryId, userId],
    )) as { id: number }[];
    if (entry.length === 0) throw apiError(NotFoundException, 'ENTRY_NOT_FOUND');

    const id = await this.linkRepository.manager.transaction(async (manager) => {
      // One lock per writer: both limits are counted under it
      await lockList(manager, 'life_entry_links', userId);
      const existing = await manager.getRepository(LifeEntryLink).findOne({ where: { metricId: metric.id, periodStart, entryId: dto.entryId } });
      if (existing) return existing.id;
      const [{ forValue, forEntry }] = (await manager.query(
        `SELECT (SELECT COUNT(*) FROM life_entry_links WHERE metric_id = $1 AND period_start = $2)::int AS "forValue",
                (SELECT COUNT(*) FROM life_entry_links WHERE entry_id = $3)::int AS "forEntry"`,
        [metric.id, periodStart, dto.entryId],
      )) as { forValue: number; forEntry: number }[];
      if (forValue >= LIFE_ENTRY_LINK_LIMIT || forEntry >= LIFE_ENTRY_LINK_LIMIT) {
        throw apiError(BadRequestException, 'LIFE_ENTRY_LINK_LIMIT_REACHED', `At most ${LIFE_ENTRY_LINK_LIMIT} notes per value and values per entry`);
      }
      const repository = manager.getRepository(LifeEntryLink);
      return (await repository.save(repository.create({ entryId: dto.entryId, metricId: metric.id, periodStart }))).id;
    });
    const [row] = (await this.linkRepository.query(`${LINKS_SQL} AND l.id = $2`, [userId, id])) as LinkRow[];
    return toLinkResponse(row);
  }

  /** Takes the link away; the entry stays as it is. */
  async unlink(userId: number, id: number): Promise<{ success: boolean }> {
    const removed = (await this.linkRepository.query(
      `WITH removed AS (
         DELETE FROM life_entry_links l USING life_metrics m, life_areas a
          WHERE l.id = $1 AND m.id = l.metric_id AND a.id = m.area_id AND a.user_id = $2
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
    period: periodNameOf(row.frequency, row.periodStart),
    areaId: row.areaId,
    areaName: row.areaName,
    areaIcon: row.areaIcon,
  };
}
