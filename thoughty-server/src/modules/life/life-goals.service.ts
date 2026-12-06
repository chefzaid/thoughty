import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { apiError } from '@/common/errors';
import { LifeGoal, type LifeGoalSpan, type LifeMetricFrequency } from '@/database/entities';
import { CreateLifeGoalDto, LIFE_GOAL_LIMIT, LifeGoalListResponseDto, LifeGoalResponseDto, UpdateLifeGoalDto } from './dto';
import { assertLifeDates } from './life-dates';
import { holdsNumbers, numberOf } from './life-metric-definition';
import { LifeLogsService } from './life-logs.service';
import { LifeMetricsService } from './life-metrics.service';
import { lockList } from './life-writes';

/** A goal's fields as checked and kept. */
type GoalFields = Pick<LifeGoal, 'name' | 'metricId' | 'logId' | 'logFieldId' | 'measure' | 'comparison' | 'span' | 'startsOn' | 'endsOn'> & { target: number };

/** The spans from the shortest; a metric's periods fit in a span as long as theirs, or longer. */
const SPAN_ORDER: readonly LifeMetricFrequency[] = ['day', 'week', 'month', 'quarter', 'year'];
/** The log fields a goal averages or adds up. */
const MEASURED_FIELD_TYPES = ['number', 'money', 'rating'];

const invalid = (message: string) => apiError(BadRequestException, 'LIFE_GOAL_INVALID', message);

/**
 * The writer's goals on their metrics and logs (ADR 0029 › Goals, targets and habits). A goal says what it measures over
 * its span and the target; its progress is worked out in the browser from the values and items the writer's pages read,
 * as the scores are, so nothing about it is stored but the goal itself. Each one is checked when it is set and changed:
 * - a metric's goal takes a metric holding numbers (not a choice or a text) whose periods fit in its span (a monthly
 *   metric in a year or a quarter, not a week); counting periods needs the metric's target, or yes for a yes or no;
 * - a log's goal counts the items done, or averages or adds up a number, amount or rating field of theirs;
 * - a goal between two days has both (`400 LIFE_DATES_INVALID` otherwise), and the other spans none.
 * A writer keeps `LIFE_GOAL_LIMIT` goals (`400 LIFE_GOAL_LIMIT_REACHED`); a goal goes with its metric, log or field.
 */
@Injectable()
export class LifeGoalsService {
  constructor(
    @InjectRepository(LifeGoal)
    private readonly goalRepository: Repository<LifeGoal>,
    private readonly metrics: LifeMetricsService,
    private readonly logs: LifeLogsService,
  ) {}

  async list(userId: number): Promise<LifeGoalListResponseDto> {
    const goals = await this.goalRepository.find({ where: { userId }, order: { id: 'ASC' } });
    return { goals: goals.map(toLifeGoalResponse), limit: LIFE_GOAL_LIMIT };
  }

  async create(userId: number, dto: CreateLifeGoalDto): Promise<LifeGoalResponseDto> {
    const fields = await this.checked(userId, {
      name: dto.name ?? null,
      metricId: dto.metricId ?? null,
      logId: dto.logId ?? null,
      logFieldId: dto.logFieldId ?? null,
      measure: dto.measure,
      comparison: dto.comparison,
      target: dto.target,
      span: dto.span,
      startsOn: dto.startsOn ?? null,
      endsOn: dto.endsOn ?? null,
    });
    const goal = await this.goalRepository.manager.transaction(async (manager) => {
      await lockList(manager, 'life_goals', userId);
      const repository = manager.getRepository(LifeGoal);
      if (await repository.count({ where: { userId } }) >= LIFE_GOAL_LIMIT) {
        throw apiError(BadRequestException, 'LIFE_GOAL_LIMIT_REACHED', `Goal limit reached (${LIFE_GOAL_LIMIT})`);
      }
      return repository.save(repository.create({ userId, ...fields, target: String(fields.target) }));
    });
    return toLifeGoalResponse(goal);
  }

  /**
   * Changes a goal, checked again as a whole. Naming a metric or a log replaces what it measures (a log's field comes
   * with it); a span other than `dates` lets the days go.
   */
  async update(userId: number, id: number, dto: UpdateLifeGoalDto): Promise<LifeGoalResponseDto> {
    const goal = await this.findOwn(userId, id);
    const subject = dto.metricId !== undefined || dto.logId !== undefined
      ? { metricId: dto.metricId ?? null, logId: dto.logId ?? null, logFieldId: dto.logFieldId ?? null }
      : { metricId: goal.metricId, logId: goal.logId, logFieldId: dto.logFieldId !== undefined ? dto.logFieldId : goal.logFieldId };
    const fields = await this.checked(userId, {
      name: dto.name !== undefined ? dto.name : goal.name,
      ...subject,
      measure: dto.measure ?? goal.measure,
      comparison: dto.comparison ?? goal.comparison,
      target: dto.target ?? Number(goal.target),
      span: dto.span ?? goal.span,
      startsOn: dto.startsOn !== undefined ? dto.startsOn : goal.startsOn,
      endsOn: dto.endsOn !== undefined ? dto.endsOn : goal.endsOn,
    });
    const saved = await this.goalRepository.save(Object.assign(goal, { ...fields, target: String(fields.target) }));
    return toLifeGoalResponse(saved);
  }

  async delete(userId: number, id: number): Promise<{ success: boolean }> {
    const goal = await this.findOwn(userId, id);
    await this.goalRepository.delete({ id: goal.id });
    return { success: true };
  }

  /** One of the writer's goals (`404 LIFE_GOAL_NOT_FOUND` otherwise). */
  private async findOwn(userId: number, id: number): Promise<LifeGoal> {
    const goal = await this.goalRepository.findOne({ where: { id, userId } });
    if (!goal) throw apiError(NotFoundException, 'LIFE_GOAL_NOT_FOUND');
    return goal;
  }

  /** The goal's fields once checked: what it measures is the writer's and measurable over its span. */
  private async checked(userId: number, fields: GoalFields): Promise<GoalFields> {
    if ((fields.metricId === null) === (fields.logId === null)) throw invalid('A goal measures one metric or one log');
    if (Number(fields.target.toFixed(6)) !== fields.target) throw invalid('A target has 6 decimals at most');
    const days = fields.span === 'dates' ? { startsOn: fields.startsOn, endsOn: fields.endsOn } : { startsOn: null, endsOn: null };
    if (fields.span === 'dates' && (days.startsOn === null || days.endsOn === null)) throw apiError(BadRequestException, 'LIFE_DATES_INVALID');
    assertLifeDates(days);
    if (fields.metricId !== null) {
      await this.checkMetric(userId, fields.metricId, fields);
      return { ...fields, ...days, logFieldId: null };
    }
    await this.logs.findOwn(userId, fields.logId!);
    if (fields.measure === 'count') {
      if (fields.logFieldId !== null) throw invalid('Counting a log’s items done reads no field');
    } else {
      if (fields.logFieldId === null) throw invalid('An average or a total reads a field of the log');
      const field = await this.logs.findOwnField(userId, fields.logFieldId);
      if (field.logId !== fields.logId) throw apiError(NotFoundException, 'LIFE_LOG_FIELD_NOT_FOUND');
      if (!MEASURED_FIELD_TYPES.includes(field.type)) throw invalid('A goal averages or adds up a number, an amount or a rating');
    }
    return { ...fields, ...days };
  }

  private async checkMetric(userId: number, metricId: number, fields: Pick<GoalFields, 'measure' | 'span'>): Promise<void> {
    const metric = await this.metrics.findOwn(userId, metricId);
    if (!holdsNumbers(metric.type)) throw invalid('A goal measures a metric holding numbers');
    if (fields.measure === 'count' && metric.type !== 'boolean' && numberOf(metric.target ?? null) === null) {
      throw invalid('Counting the periods that meet the target needs the metric’s target');
    }
    if (!spanHolds(fields.span, metric.frequency)) throw invalid('The metric’s periods do not fit in this span');
  }
}

/** Whether a span holds whole periods of a metric: as long as them or longer; two days of the writer's hold any. */
export function spanHolds(span: LifeGoalSpan, frequency: LifeMetricFrequency): boolean {
  return span === 'dates' || SPAN_ORDER.indexOf(frequency) <= SPAN_ORDER.indexOf(span);
}

export function toLifeGoalResponse(goal: LifeGoal): LifeGoalResponseDto {
  return {
    id: goal.id,
    name: goal.name,
    metricId: goal.metricId,
    logId: goal.logId,
    logFieldId: goal.logFieldId,
    measure: goal.measure,
    comparison: goal.comparison,
    target: Number(goal.target),
    span: goal.span,
    startsOn: goal.startsOn ?? null,
    endsOn: goal.endsOn ?? null,
  };
}
