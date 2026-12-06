import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, IsNull, Repository } from 'typeorm';
import { LifeMetric, type LifeMetricFrequency } from '@/database/entities';
import { LifeCheckInResponseDto } from './dto';
import { LifeAreasService } from './life-areas.service';
import { type CheckInMetric, dueOn, periodAround } from './life-check-in-due';
import { LifeCheckInReflectionsService } from './life-check-in-reflections.service';
import { LifeEntryLinksService } from './life-entry-links.service';
import { LifeMetricsService, toLifeMetricResponse } from './life-metrics.service';
import { LifeValuesService } from './life-values.service';
import { WritersCalendarService } from '@/modules/writers-calendar';

interface DueMetricRow {
  id: number;
  frequency: LifeMetricFrequency;
  startsOn: string | null;
  endsOn: string | null;
  areaStartsOn: string | null;
  areaEndsOn: string | null;
}

/**
 * The periodic check-in (ADR 0029 › Links and check-ins): every metric the check-in asks for across the writer's tracked
 * areas, with what the screen needs to work out what is due and fill it in one place, and what the reminder counts.
 */
@Injectable()
export class LifeCheckInService {
  constructor(
    @InjectRepository(LifeMetric)
    private readonly metricRepository: Repository<LifeMetric>,
    private readonly areas: LifeAreasService,
    private readonly metrics: LifeMetricsService,
    private readonly values: LifeValuesService,
    private readonly links: LifeEntryLinksService,
    private readonly reflections: LifeCheckInReflectionsService,
    private readonly calendar: WritersCalendarService,
  ) {}

  /**
   * The tracked areas and their tracked metrics the check-in asks for, in the writer's order, with their values and
   * notes from 1 January of the year before `today` (the periods the screen shows: this one, the one before and the
   * earlier ones still empty), and the reflections written on `today`.
   */
  async describe(userId: number, today: string): Promise<LifeCheckInResponseDto> {
    const areas = (await this.areas.list(userId)).areas.filter((area) => !area.archived);
    const order = new Map(areas.map((area, index) => [area.id, index]));
    const metrics = (await this.metricRepository.find({
      where: { areaId: In([...order.keys()]), archivedAt: IsNull(), checkIn: true },
      order: { position: 'ASC', id: 'ASC' },
    })).sort((left, right) => (order.get(left.areaId) ?? 0) - (order.get(right.areaId) ?? 0));
    const ids = metrics.map((metric) => metric.id);
    const since = `${Number(today.slice(0, 4)) - 1}-01-01`;
    const [counts, values, links, reflections] = await Promise.all([
      this.metrics.valueCounts(ids),
      this.values.listSince(ids, since),
      this.links.linksOf(userId, { metricIds: ids, since }),
      this.reflections.ofDay(userId, today),
    ]);
    return { areas, metrics: metrics.map((metric) => toLifeMetricResponse(metric, counts.get(metric.id) ?? 0)), values, links, reflections };
  }

  /** How many values the check-in asks for on the writer's day `day`: those of the periods that end that day, still empty. */
  async dueCount(userId: number, day: string): Promise<number> {
    const rows = (await this.metricRepository.query(
      `SELECT m.id, m.frequency, to_char(m.starts_on, 'YYYY-MM-DD') AS "startsOn", to_char(m.ends_on, 'YYYY-MM-DD') AS "endsOn",
              to_char(a.starts_on, 'YYYY-MM-DD') AS "areaStartsOn", to_char(a.ends_on, 'YYYY-MM-DD') AS "areaEndsOn"
         FROM life_metrics m JOIN life_areas a ON a.id = m.area_id
        WHERE a.user_id = $1 AND a.archived_at IS NULL AND m.archived_at IS NULL AND m.check_in`,
      [userId],
    )) as DueMetricRow[];
    if (rows.length === 0) return 0;
    const metrics: CheckInMetric[] = rows.map((row) => ({
      id: row.id,
      frequency: row.frequency,
      area: { start: row.areaStartsOn, end: row.areaEndsOn },
      own: { start: row.startsOn, end: row.endsOn },
    }));
    const { weekStart } = await this.calendar.effective(userId);
    const starts = [...new Set(metrics.map((metric) => periodAround(metric.frequency, day, weekStart).start))];
    const recorded = (await this.metricRepository.query(
      `SELECT metric_id AS "metricId", to_char(period_start, 'YYYY-MM-DD') AS "periodStart"
         FROM life_metric_values WHERE metric_id = ANY($1::int[]) AND period_start = ANY($2::date[])`,
      [metrics.map((metric) => metric.id), starts],
    )) as { metricId: number; periodStart: string }[];
    return dueOn(day, metrics, new Set(recorded.map((row) => `${row.metricId}:${row.periodStart}`)), weekStart).length;
  }
}
