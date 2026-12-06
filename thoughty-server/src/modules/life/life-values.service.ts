import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { apiError } from '@/common/errors';
import { LifeMetricValue, type LifeMetricFrequency } from '@/database/entities';
import { LifeValueListResponseDto, LifeValueResponseDto, SetLifeValueDto } from './dto';
import { LifeAreasService } from './life-areas.service';
import { definitionOf, holdsNumbers, valueFits } from './life-metric-definition';
import { LifeMetricsService } from './life-metrics.service';
import { periodNameOf, periodStartOf } from './life-periods';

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
 * metric keeps its values as they are (`409 LIFE_METRIC_ARCHIVED`).
 */
@Injectable()
export class LifeValuesService {
  constructor(
    @InjectRepository(LifeMetricValue)
    private readonly valueRepository: Repository<LifeMetricValue>,
    private readonly areas: LifeAreasService,
    private readonly metrics: LifeMetricsService,
  ) {}

  async list(userId: number, areaId: number): Promise<LifeValueListResponseDto> {
    const area = await this.areas.findOwn(userId, areaId);
    const rows = (await this.valueRepository.query(
      `SELECT v.metric_id AS "metricId", m.frequency, to_char(v.period_start, 'YYYY-MM-DD') AS "periodStart", ${VALUE_COLUMNS}
         FROM life_metric_values v JOIN life_metrics m ON m.id = v.metric_id
        WHERE m.area_id = $1
        ORDER BY m.position, m.id, v.period_start`,
      [area.id],
    )) as StoredValueRow[];
    return { values: rows.map(toLifeValueResponse) };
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
    const periodStart = periodStartOf(metric.frequency, period);
    if (metric.archivedAt !== null) {
      throw apiError(ConflictException, 'LIFE_METRIC_ARCHIVED');
    }
    const notApplicable = dto.notApplicable === true;
    const value = dto.value ?? null;
    const text = dto.text ?? null;
    if ([value, text, notApplicable || null].filter((given) => given !== null).length !== 1) {
      throw apiError(BadRequestException, 'VALIDATION_FAILED', 'A period has one value, a text or not applicable');
    }
    const definition = definitionOf(metric);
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
    const periodStart = periodStartOf(metric.frequency, period);
    if (metric.archivedAt !== null) {
      throw apiError(ConflictException, 'LIFE_METRIC_ARCHIVED');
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
  };
}
