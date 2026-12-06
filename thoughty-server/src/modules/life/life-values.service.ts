import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { apiError } from '@/common/errors';
import { LifeMetricValue, type LifeMetricFrequency } from '@/database/entities';
import { LifeValueListResponseDto, LifeValueResponseDto, SetLifeValueDto } from './dto';
import { LifeAreasService } from './life-areas.service';
import { LifeCountersService } from './life-counters';
import { definitionOf, holdsNumbers, valueFits } from './life-metric-definition';
import { LifeMetricsService } from './life-metrics.service';
import { periodNameOf, periodStartOf } from './life-periods';
import { WritersCalendarService } from '@/modules/writers-calendar';

interface StoredValueRow {
  metricId: number;
  frequency: LifeMetricFrequency;
  periodStart: string;
  numberValue: string | null;
  choiceValue: number | null;
  textValue: string | null;
  notApplicable: boolean;
}

const VALUE_COLUMNS = `v.number_value AS "numberValue", v.choice_value AS "choiceValue", v.text_value AS "textValue", v.not_applicable AS "notApplicable"`;

/**
 * The values of the writer's metrics, one per metric and period (ADR 0029). A period without a row has no data; a row
 * holds a number (zero is a number), a choice's option or a text, or says the period does not apply. An archived
 * metric keeps its values as they are (`409 LIFE_METRIC_ARCHIVED`). A counter's periods in which the writer wrote an
 * entry are counted from the entries, not typed (`409 LIFE_COUNTER_COUNTED`); its other periods take a count by hand. A
 * formula is calculated from the others in the browser (ADR 0031) and holds no value (`409 LIFE_FORMULA_CALCULATED`).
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
  ) {}

  /**
   * Every value of the area's metrics, by metric and period. A counter's counted periods come from the entries (`counted`),
   * in place of a count typed by hand before the period had entries; its other periods keep what was typed.
   */
  async list(userId: number, areaId: number): Promise<LifeValueListResponseDto> {
    const area = await this.areas.findOwn(userId, areaId);
    const rows = (await this.valueRepository.query(
      `SELECT v.metric_id AS "metricId", m.frequency, to_char(v.period_start, 'YYYY-MM-DD') AS "periodStart", ${VALUE_COLUMNS}
         FROM life_metric_values v JOIN life_metrics m ON m.id = v.metric_id
        WHERE m.area_id = $1
        ORDER BY m.position, m.id, v.period_start`,
      [area.id],
    )) as StoredValueRow[];
    const metrics = (await this.valueRepository.query(
      'SELECT id, frequency, type FROM life_metrics WHERE area_id = $1 ORDER BY position, id',
      [area.id],
    )) as { id: number; frequency: LifeMetricFrequency; type: string }[];
    const counters = metrics.filter((metric) => metric.type === 'counter');
    if (counters.length === 0) return { values: rows.map(toLifeValueResponse) };
    const counts = await this.counters.counts(userId, counters.map((metric) => metric.id));
    const typed = rows.filter((row) => !counts.get(row.metricId)?.has(row.periodStart)).map(toLifeValueResponse);
    const counted = counters.flatMap((metric) => [...(counts.get(metric.id) ?? [])].map(([periodStart, count]): LifeValueResponseDto => ({
      metricId: metric.id,
      period: periodNameOf(metric.frequency, periodStart),
      value: count,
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
    const notApplicable = dto.notApplicable === true;
    const value = dto.value ?? null;
    const text = dto.text ?? null;
    if ([value, text, notApplicable || null].filter((given) => given !== null).length !== 1) {
      throw apiError(BadRequestException, 'VALIDATION_FAILED', 'A period has one value, a text or not applicable');
    }
    const definition = definitionOf(metric);
    if (definition.type === 'counter' && await this.counters.isCounted(userId, metric.frequency, periodStart)) {
      throw apiError(ConflictException, 'LIFE_COUNTER_COUNTED');
    }
    // A text metric takes words, every other type a number (a choice its option's key)
    const wrongKind = definition.type === 'text' ? value !== null : text !== null;
    if (wrongKind || (value !== null && !valueFits(definition, value))) {
      throw apiError(BadRequestException, 'LIFE_VALUE_OUT_OF_RANGE');
    }
    const numberValue = value !== null && holdsNumbers(definition.type) ? String(value) : null;
    const choiceValue = value !== null && definition.type === 'choice' ? value : null;
    const [row] = (await this.valueRepository.query(
      `INSERT INTO life_metric_values AS v (metric_id, period_start, number_value, choice_value, text_value, not_applicable)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (metric_id, period_start)
       DO UPDATE SET number_value = EXCLUDED.number_value, choice_value = EXCLUDED.choice_value, text_value = EXCLUDED.text_value,
                     not_applicable = EXCLUDED.not_applicable, updated_at = CURRENT_TIMESTAMP
       RETURNING v.metric_id AS "metricId", to_char(v.period_start, 'YYYY-MM-DD') AS "periodStart", ${VALUE_COLUMNS}`,
      [metric.id, periodStart, numberValue, choiceValue, text, notApplicable],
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
    counted: false,
  };
}
