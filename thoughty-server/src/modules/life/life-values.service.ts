import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { apiError } from '@/common/errors';
import { LifeMetricValue, type LifeMetricFrequency } from '@/database/entities';
import { LifeValueListResponseDto, LifeValueResponseDto, SetLifeValueDto } from './dto';
import { LifeAreasService } from './life-areas.service';
import { LifeCountersService } from './life-counters';
import { LifeLogFeedsService } from './life-log-feeds';
import { definitionOf } from './life-metric-definition';
import { LifeMetricsService } from './life-metrics.service';
import { periodNameOf, periodStartOf } from './life-periods';
import { valueColumns } from './life-value-cells';
import { WritersCalendarService } from '@/modules/writers-calendar';

interface StoredValueRow {
  metricId: number;
  frequency: LifeMetricFrequency;
  periodStart: string;
  numberValue: string | null;
  choiceValue: number | null;
  textValue: string | null;
  notApplicable: boolean;
  marker: string | null;
  coverage: string | null;
}

const VALUE_COLUMNS = `v.number_value AS "numberValue", v.choice_value AS "choiceValue", v.text_value AS "textValue", v.not_applicable AS "notApplicable",
  v.marker, v.coverage`;

/**
 * The values of the writer's metrics, one per metric and period (ADR 0029). A period without a row has no data; a row
 * holds a number (zero is a number), a choice's option or a text, or says the period does not apply. An archived
 * metric keeps its values as they are (`409 LIFE_METRIC_ARCHIVED`). A value may carry a marker typed after `|` in its cell. A counter's periods in which the writer wrote an
 * entry are counted from the entries, not typed (`409 LIFE_COUNTER_COUNTED`), and a mood metric's periods with an entry with a
 * mood are their moods' average (`409 LIFE_MOOD_RECORDED`); its other periods take a count by hand, and
 * so does a log metric outside the periods its log feeds (`409 LIFE_LOG_FED`). A formula is calculated from the others
 * in the browser (ADR 0031) and holds no value (`409 LIFE_FORMULA_CALCULATED`).
 */
@Injectable()
export class LifeValuesService {
  constructor(
    @InjectRepository(LifeMetricValue)
    private readonly valueRepository: Repository<LifeMetricValue>,
    private readonly areas: LifeAreasService,
    private readonly metrics: LifeMetricsService,
    private readonly counters: LifeCountersService,
    private readonly calendar: WritersCalendarService,
    private readonly logFeeds: LifeLogFeedsService,
  ) {}

  /**
   * Every value of the area's metrics, by metric and period, with those of the other areas' metrics its formulas read,
   * directly or through other formulas (ADR 0031 › Across areas), so the page can work them out. A counter's counted
   * periods come from the entries and a log metric's fed periods from its log (`counted`), in place of a value typed by
   * hand before; their other periods keep what was typed.
   */
  async list(userId: number, areaId: number): Promise<LifeValueListResponseDto> {
    const area = await this.areas.findOwn(userId, areaId);
    // The area's metrics in their order, then those its formulas read elsewhere, through every formula between
    const metrics = (await this.valueRepository.query(
      `WITH RECURSIVE reads(id) AS (
         SELECT i.input_metric_id FROM life_metric_inputs i JOIN life_metrics f ON f.id = i.metric_id WHERE f.area_id = $1
         UNION
         SELECT i.input_metric_id FROM life_metric_inputs i JOIN reads r ON r.id = i.metric_id
       )
       SELECT m.id, m.frequency, m.type FROM life_metrics m JOIN life_areas a ON a.id = m.area_id
        WHERE a.user_id = $2 AND (m.area_id = $1 OR m.id IN (SELECT id FROM reads))
        ORDER BY m.area_id <> $1, a.position, a.id, m.position, m.id`,
      [area.id, userId],
    )) as { id: number; frequency: LifeMetricFrequency; type: string }[];
    const rows = (await this.valueRepository.query(
      `SELECT v.metric_id AS "metricId", m.frequency, to_char(v.period_start, 'YYYY-MM-DD') AS "periodStart", ${VALUE_COLUMNS}
         FROM life_metric_values v JOIN life_metrics m ON m.id = v.metric_id
        WHERE v.metric_id = ANY($1::int[])
        ORDER BY v.period_start`,
      [metrics.map((metric) => metric.id)],
    )) as StoredValueRow[];
    const idsOf = (type: string) => metrics.filter((metric) => metric.type === type).map((metric) => metric.id);
    const worked = new Map([
      ...await this.counters.counts(userId, idsOf('counter')),
      ...await this.counters.moods(userId, idsOf('mood')),
      ...await this.logFeeds.sums(userId, idsOf('log')),
    ]);
    const typed = rows.filter((row) => !worked.get(row.metricId)?.has(row.periodStart)).map(toLifeValueResponse);
    const counted = metrics.flatMap((metric) => [...(worked.get(metric.id) ?? [])].map(([periodStart, value]): LifeValueResponseDto => ({
      metricId: metric.id,
      period: periodNameOf(metric.frequency, periodStart),
      value,
      text: null,
      notApplicable: false,
      counted: true,
    })));
    // In the metrics' order, then by period (period names of one metric sort as their days do)
    const order = new Map(metrics.map((metric, index) => [metric.id, index]));
    const values = [...typed, ...counted].sort((left, right) =>
      (order.get(left.metricId) ?? 0) - (order.get(right.metricId) ?? 0) || left.period.localeCompare(right.period));
    return { values };
  }

  /** The values of some metrics (the writer's, already checked) in periods starting on or after `since` (`YYYY-MM-DD`). */
  async listSince(metricIds: readonly number[], since: string): Promise<LifeValueResponseDto[]> {
    if (metricIds.length === 0) return [];
    const rows = (await this.valueRepository.query(
      `SELECT v.metric_id AS "metricId", m.frequency, to_char(v.period_start, 'YYYY-MM-DD') AS "periodStart", ${VALUE_COLUMNS}
         FROM life_metric_values v JOIN life_metrics m ON m.id = v.metric_id
        WHERE v.metric_id = ANY($1::int[]) AND v.period_start >= $2::date
        ORDER BY m.position, m.id, v.period_start`,
      [metricIds, since],
    )) as StoredValueRow[];
    return rows.map(toLifeValueResponse);
  }

  async set(userId: number, metricId: number, period: string, dto: SetLifeValueDto): Promise<LifeValueResponseDto> {
    const metric = await this.metrics.findOwn(userId, metricId);
    const periodStart = periodStartOf(metric.frequency, period, (await this.calendar.effective(userId)).weekStart);
    if (metric.archivedAt !== null) {
      throw apiError(ConflictException, 'LIFE_METRIC_ARCHIVED');
    }
    if (metric.type === 'formula') {
      throw apiError(ConflictException, 'LIFE_FORMULA_CALCULATED');
    }
    const definition = definitionOf(metric);
    const columns = valueColumns(definition, dto);
    if (columns === null || columns === 'VALIDATION_FAILED') {
      throw apiError(BadRequestException, 'VALIDATION_FAILED', 'A period has one value, a text or not applicable, and a marker only beside one');
    }
    if (definition.type === 'counter' && await this.counters.isCounted(userId, metric.frequency, periodStart)) {
      throw apiError(ConflictException, 'LIFE_COUNTER_COUNTED');
    }
    if (definition.type === 'mood' && await this.counters.hasMood(userId, metric.frequency, periodStart)) {
      throw apiError(ConflictException, 'LIFE_MOOD_RECORDED');
    }
    if (definition.type === 'log' && await this.logFeeds.isFed(userId, metric, periodStart)) {
      throw apiError(ConflictException, 'LIFE_LOG_FED');
    }
    if (columns === 'LIFE_VALUE_OUT_OF_RANGE') {
      throw apiError(BadRequestException, 'LIFE_VALUE_OUT_OF_RANGE');
    }
    const [row] = (await this.valueRepository.query(
      `INSERT INTO life_metric_values AS v (metric_id, period_start, number_value, choice_value, text_value, not_applicable, marker, coverage)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       ON CONFLICT (metric_id, period_start)
       DO UPDATE SET number_value = EXCLUDED.number_value, choice_value = EXCLUDED.choice_value, text_value = EXCLUDED.text_value,
                     not_applicable = EXCLUDED.not_applicable, marker = EXCLUDED.marker, coverage = EXCLUDED.coverage, updated_at = CURRENT_TIMESTAMP
       RETURNING v.metric_id AS "metricId", to_char(v.period_start, 'YYYY-MM-DD') AS "periodStart", ${VALUE_COLUMNS}`,
      [metric.id, periodStart, columns.numberValue, columns.choiceValue, columns.textValue, columns.notApplicable, columns.marker, columns.coverage],
    )) as Omit<StoredValueRow, 'frequency'>[];
    return toLifeValueResponse({ ...row, frequency: metric.frequency });
  }

  /** Leaves the period without data, whether it had a value or not. */
  async clear(userId: number, metricId: number, period: string): Promise<{ success: boolean }> {
    const metric = await this.metrics.findOwn(userId, metricId);
    const periodStart = periodStartOf(metric.frequency, period, (await this.calendar.effective(userId)).weekStart);
    if (metric.archivedAt !== null) {
      throw apiError(ConflictException, 'LIFE_METRIC_ARCHIVED');
    }
    if (metric.type === 'formula') {
      throw apiError(ConflictException, 'LIFE_FORMULA_CALCULATED');
    }
    await this.valueRepository.delete({ metricId: metric.id, periodStart });
    return { success: true };
  }
}

function toLifeValueResponse(row: StoredValueRow): LifeValueResponseDto {
  return {
    metricId: row.metricId,
    period: periodNameOf(row.frequency, row.periodStart),
    value: row.choiceValue ?? (row.numberValue === null ? null : Number(row.numberValue)),
    text: row.textValue,
    notApplicable: row.notApplicable,
    ...(row.marker !== null && { marker: row.marker }),
    ...(row.coverage !== null && row.coverage !== undefined && { coverage: Number(row.coverage) }),
    counted: false,
  };
}
