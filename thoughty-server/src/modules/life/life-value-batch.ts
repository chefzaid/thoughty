import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { EntityManager } from 'typeorm';
import { Repository } from 'typeorm';
import { LifeArea, LifeMetric } from '@/database/entities';
import { WritersCalendarService } from '@/modules/writers-calendar';
import type { LifeValueChangeDto, LifeValueRefusalCode, LifeValueRefusalDto, LifeValuesResponseDto, LifeValueStateDto, SetLifeValuesDto } from './dto';
import { LifeCountersService } from './life-counters';
import { LifeLogFeedsService } from './life-log-feeds';
import { definitionOf } from './life-metric-definition';
import { periodNameOf, periodStartOf } from './life-periods';
import { valueColumns, type LifeValueColumns } from './life-value-cells';

/** A cell that passed every check, with the period it starts on and what it writes (`null` leaves it without data). */
interface Accepted {
  metric: LifeMetric;
  periodStart: string;
  columns: LifeValueColumns | null;
}

interface StoredState {
  metricId: number;
  periodStart: string;
  numberValue: string | null;
  choiceValue: number | null;
  textValue: string | null;
  notApplicable: boolean;
  marker: string | null;
  coverage: string | null;
}

const keyOf = (metricId: number, periodStart: string) => `${metricId}:${periodStart}`;

function stateOf(columns: Omit<StoredState, 'metricId' | 'periodStart'> | null): LifeValueStateDto | null {
  if (!columns) return null;
  return {
    value: columns.choiceValue ?? (columns.numberValue === null ? null : Number(columns.numberValue)),
    text: columns.textValue,
    notApplicable: columns.notApplicable,
    ...(columns.marker !== null && { marker: columns.marker }),
    ...(columns.coverage !== null && columns.coverage !== undefined && { coverage: Number(columns.coverage) }),
  };
}

/**
 * Several periods of the writer's metrics recorded at once (ADR 0029 › Bringing history in): a block pasted into a
 * grid, a fill, or a part of a spreadsheet import. Each cell is checked as `PUT …/values/:period` checks one, and one
 * refused is reported without stopping the others; those accepted are written in one transaction, each with what it
 * held before, so the change can be taken back by sending those back. A cell holding none of a value, a text and not
 * applicable leaves its period without data.
 */
/** Why a worked-out period takes no value by hand, by the metric's type. */
const WORKED_REFUSAL: Partial<Record<LifeMetric['type'], LifeValueRefusalCode>> = { log: 'LIFE_LOG_FED', mood: 'LIFE_MOOD_RECORDED' };

@Injectable()
export class LifeValueBatchService {
  constructor(
    @InjectRepository(LifeMetric)
    private readonly metricRepository: Repository<LifeMetric>,
    private readonly counters: LifeCountersService,
    private readonly logFeeds: LifeLogFeedsService,
    private readonly calendar: WritersCalendarService,
  ) {}

  async setMany(userId: number, dto: SetLifeValuesDto): Promise<LifeValuesResponseDto> {
    const ids = [...new Set(dto.cells.map((cell) => cell.metricId))];
    const metrics = await this.metricRepository
      .createQueryBuilder('metric')
      .innerJoin(LifeArea, 'area', 'area.id = metric.area_id')
      .where('metric.id IN (:...ids) AND area.user_id = :userId', { ids, userId })
      .getMany();
    const byId = new Map(metrics.map((metric) => [metric.id, metric]));
    const idsOf = (type: LifeMetric['type']) => metrics.filter((metric) => metric.type === type).map((metric) => metric.id);
    // The periods a counter counts from the entries, a mood metric averages from them, or a log feeds, take no value by hand
    const worked = new Map([
      ...await this.counters.counts(userId, idsOf('counter')),
      ...await this.counters.moods(userId, idsOf('mood')),
      ...await this.logFeeds.sums(userId, idsOf('log')),
    ]);
    const { weekStart } = await this.calendar.effective(userId);

    const accepted: Accepted[] = [];
    const refused: LifeValueRefusalDto[] = [];
    const seen = new Set<string>();
    for (const cell of dto.cells) {
      const refuse = (code: LifeValueRefusalCode) => refused.push({ metricId: cell.metricId, period: cell.period, code });
      const metric = byId.get(cell.metricId);
      if (!metric) {
        refuse('LIFE_METRIC_NOT_FOUND');
        continue;
      }
      let periodStart: string;
      try {
        periodStart = periodStartOf(metric.frequency, cell.period, weekStart);
      } catch (error) {
        if (!(error instanceof BadRequestException)) throw error;
        refuse('LIFE_PERIOD_INVALID');
        continue;
      }
      const code = this.refusal(metric, periodStart, worked, seen);
      const columns = code ? null : valueColumns(definitionOf(metric), cell);
      if (code || typeof columns === 'string') {
        refuse(code ?? (columns as LifeValueRefusalCode));
        continue;
      }
      seen.add(keyOf(metric.id, periodStart));
      accepted.push({ metric, periodStart, columns });
    }
    const saved = accepted.length === 0 ? [] : await this.metricRepository.manager.transaction((manager) => this.write(manager, accepted));
    return { saved, refused };
  }

  /** Why a period of the metric takes no value: archived, calculated, counted or fed, or named twice in the batch. */
  private refusal(metric: LifeMetric, periodStart: string, worked: Map<number, Map<string, number>>, seen: Set<string>): LifeValueRefusalCode | null {
    if (metric.archivedAt !== null) return 'LIFE_METRIC_ARCHIVED';
    if (metric.type === 'formula') return 'LIFE_FORMULA_CALCULATED';
    if (worked.get(metric.id)?.has(periodStart)) return WORKED_REFUSAL[metric.type] ?? 'LIFE_COUNTER_COUNTED';
    if (seen.has(keyOf(metric.id, periodStart))) return 'VALIDATION_FAILED';
    return null;
  }

  /** Reads what the periods hold (locking those rows), writes the values, removes the periods left without data. */
  private async write(manager: EntityManager, accepted: readonly Accepted[]): Promise<LifeValueChangeDto[]> {
    const before = (await manager.query(
      `SELECT v.metric_id AS "metricId", to_char(v.period_start, 'YYYY-MM-DD') AS "periodStart", v.number_value AS "numberValue",
              v.choice_value AS "choiceValue", v.text_value AS "textValue", v.not_applicable AS "notApplicable", v.marker, v.coverage
         FROM life_metric_values v
         JOIN unnest($1::int[], $2::date[]) AS cell(metric_id, period_start)
           ON cell.metric_id = v.metric_id AND cell.period_start = v.period_start
          FOR UPDATE OF v`,
      [accepted.map((cell) => cell.metric.id), accepted.map((cell) => cell.periodStart)],
    )) as StoredState[];
    const held = new Map(before.map((row) => [keyOf(row.metricId, row.periodStart), row]));
    const written = accepted.filter((cell): cell is Accepted & { columns: LifeValueColumns } => cell.columns !== null);
    const cleared = accepted.filter((cell) => cell.columns === null);
    if (written.length > 0) {
      await manager.query(
        `INSERT INTO life_metric_values AS v (metric_id, period_start, number_value, choice_value, text_value, not_applicable, marker, coverage)
         SELECT * FROM unnest($1::int[], $2::date[], $3::numeric[], $4::int[], $5::text[], $6::boolean[], $7::text[], $8::numeric[])
         ON CONFLICT (metric_id, period_start)
         DO UPDATE SET number_value = EXCLUDED.number_value, choice_value = EXCLUDED.choice_value, text_value = EXCLUDED.text_value,
                       not_applicable = EXCLUDED.not_applicable, marker = EXCLUDED.marker, coverage = EXCLUDED.coverage, updated_at = CURRENT_TIMESTAMP`,
        [
          written.map((cell) => cell.metric.id),
          written.map((cell) => cell.periodStart),
          written.map((cell) => cell.columns.numberValue),
          written.map((cell) => cell.columns.choiceValue),
          written.map((cell) => cell.columns.textValue),
          written.map((cell) => cell.columns.notApplicable),
          written.map((cell) => cell.columns.marker),
          written.map((cell) => cell.columns.coverage),
        ],
      );
    }
    if (cleared.length > 0) {
      await manager.query(
        `DELETE FROM life_metric_values v
          USING unnest($1::int[], $2::date[]) AS cell(metric_id, period_start)
          WHERE v.metric_id = cell.metric_id AND v.period_start = cell.period_start`,
        [cleared.map((cell) => cell.metric.id), cleared.map((cell) => cell.periodStart)],
      );
    }
    return accepted.map(({ metric, periodStart, columns }) => ({
      metricId: metric.id,
      period: periodNameOf(metric.frequency, periodStart),
      before: stateOf(held.get(keyOf(metric.id, periodStart)) ?? null),
      after: stateOf(columns),
    }));
  }
}
