import { BadRequestException, NotFoundException } from '@nestjs/common';
import { apiError } from '@/common/errors';
import { expectApiError } from '@/common/errors/api-error.test-helpers';
import type { LifeGoal } from '@/database/entities';
import { LIFE_GOAL_LIMIT } from './dto';
import { LifeGoalsService, spanHolds } from './life-goals.service';
import { happinessMetric, repositoryDouble } from './life.test-helpers';

const stored = (changes: Partial<LifeGoal> = {}): LifeGoal => ({
  id: 4, userId: 7, name: null, metricId: 12, logId: null, logFieldId: null, measure: 'average', comparison: 'at_least', target: '4.000000',
  span: 'year', startsOn: null, endsOn: null, ...changes,
}) as LifeGoal;

describe('LifeGoalsService', () => {
  let goals: ReturnType<typeof repositoryDouble>;
  let metrics: { findOwn: jest.Mock };
  let logs: { findOwn: jest.Mock; findOwnField: jest.Mock };
  let service: LifeGoalsService;

  beforeEach(() => {
    goals = repositoryDouble();
    metrics = { findOwn: jest.fn().mockResolvedValue(happinessMetric()) };
    logs = { findOwn: jest.fn().mockResolvedValue({ id: 5 }), findOwnField: jest.fn().mockResolvedValue({ id: 9, logId: 5, type: 'number' }) };
    service = new LifeGoalsService(goals.repository as never, metrics as never, logs as never);
  });

  it('lists the writer’s goals in the order they were set', async () => {
    goals.repository.find.mockResolvedValue([stored(), stored({ id: 6, metricId: null, logId: 5, measure: 'count', target: '20.000000' })]);

    await expect(service.list(7)).resolves.toEqual({
      goals: [
        { id: 4, name: null, metricId: 12, logId: null, logFieldId: null, measure: 'average', comparison: 'at_least', target: 4, span: 'year', startsOn: null, endsOn: null },
        expect.objectContaining({ id: 6, logId: 5, measure: 'count', target: 20 }),
      ],
      limit: LIFE_GOAL_LIMIT,
    });
    expect(goals.repository.find).toHaveBeenCalledWith({ where: { userId: 7 }, order: { id: 'ASC' } });
  });

  it('sets a goal on a metric under the writer’s lock, up to the limit', async () => {
    const created = await service.create(7, { metricId: 12, measure: 'average', comparison: 'at_least', target: 4, span: 'year', startsOn: '2026-01-01' });

    expect(created).toMatchObject({ metricId: 12, logId: null, measure: 'average', target: 4, span: 'year', startsOn: null, endsOn: null });
    expect(goals.repository.save).toHaveBeenCalledWith(expect.objectContaining({ userId: 7, target: '4' }));
    expect(goals.manager.query).toHaveBeenCalledWith('SELECT pg_advisory_xact_lock(hashtext($1), $2)', ['life_goals', 7]);
    goals.repository.count.mockResolvedValue(LIFE_GOAL_LIMIT);
    await expectApiError(service.create(7, { metricId: 12, measure: 'total', comparison: 'at_least', target: 4, span: 'year' }), BadRequestException, 'LIFE_GOAL_LIMIT_REACHED');
  });

  it('refuses a goal that measures both or neither, more than 6 decimals, or days missing for two days', async () => {
    const goal = { measure: 'average', comparison: 'at_least', target: 4, span: 'year' } as const;
    await expectApiError(service.create(7, goal), BadRequestException, 'LIFE_GOAL_INVALID');
    await expectApiError(service.create(7, { ...goal, metricId: 12, logId: 5 }), BadRequestException, 'LIFE_GOAL_INVALID');
    await expectApiError(service.create(7, { ...goal, metricId: 12, target: 1.1234567 }), BadRequestException, 'LIFE_GOAL_INVALID');
    await expectApiError(service.create(7, { ...goal, metricId: 12, span: 'dates', startsOn: '2026-01-01' }), BadRequestException, 'LIFE_DATES_INVALID');
    await expectApiError(service.create(7, { ...goal, metricId: 12, span: 'dates', startsOn: '2026-05-01', endsOn: '2026-01-01' }), BadRequestException, 'LIFE_DATES_INVALID');
    await expect(service.create(7, { ...goal, metricId: 12, span: 'dates', startsOn: '2026-01-01', endsOn: '2026-06-30' }))
      .resolves.toMatchObject({ span: 'dates', startsOn: '2026-01-01', endsOn: '2026-06-30' });
  });

  it('measures a metric holding numbers whose periods fit in the span, counting periods only against a target or yes', async () => {
    const goal = { metricId: 12, comparison: 'at_least', target: 4, span: 'month' } as const;
    await expectApiError(service.create(7, { ...goal, measure: 'count' }), BadRequestException, 'LIFE_GOAL_INVALID');
    metrics.findOwn.mockResolvedValue(happinessMetric({ target: '4.000000' }));
    await expect(service.create(7, { ...goal, measure: 'count' })).resolves.toMatchObject({ measure: 'count' });
    metrics.findOwn.mockResolvedValue(happinessMetric({ type: 'boolean', frequency: 'day' }));
    await expect(service.create(7, { ...goal, measure: 'count', logFieldId: 9 })).resolves.toMatchObject({ logFieldId: null });
    metrics.findOwn.mockResolvedValue(happinessMetric({ frequency: 'year' }));
    await expectApiError(service.create(7, { ...goal, measure: 'average' }), BadRequestException, 'LIFE_GOAL_INVALID');
    metrics.findOwn.mockResolvedValue(happinessMetric({ type: 'choice' }));
    await expectApiError(service.create(7, { ...goal, measure: 'average' }), BadRequestException, 'LIFE_GOAL_INVALID');
    metrics.findOwn.mockRejectedValue(apiError(NotFoundException, 'LIFE_METRIC_NOT_FOUND'));
    await expectApiError(service.create(7, { ...goal, measure: 'average' }), NotFoundException, 'LIFE_METRIC_NOT_FOUND');
  });

  it('counts a log’s items done, or averages or adds up a number, amount or rating field of that log', async () => {
    const goal = { logId: 5, comparison: 'at_least', target: 20, span: 'year' } as const;
    await expect(service.create(7, { ...goal, measure: 'count' })).resolves.toMatchObject({ logId: 5, logFieldId: null, measure: 'count' });
    await expectApiError(service.create(7, { ...goal, measure: 'count', logFieldId: 9 }), BadRequestException, 'LIFE_GOAL_INVALID');
    await expectApiError(service.create(7, { ...goal, measure: 'total' }), BadRequestException, 'LIFE_GOAL_INVALID');
    await expect(service.create(7, { ...goal, measure: 'total', logFieldId: 9 })).resolves.toMatchObject({ logFieldId: 9 });
    logs.findOwnField.mockResolvedValue({ id: 9, logId: 6, type: 'number' });
    await expectApiError(service.create(7, { ...goal, measure: 'average', logFieldId: 9 }), NotFoundException, 'LIFE_LOG_FIELD_NOT_FOUND');
    logs.findOwnField.mockResolvedValue({ id: 9, logId: 5, type: 'text' });
    await expectApiError(service.create(7, { ...goal, measure: 'average', logFieldId: 9 }), BadRequestException, 'LIFE_GOAL_INVALID');
  });

  it('changes a goal, checked again as a whole, and lets one go', async () => {
    goals.repository.findOne.mockResolvedValue(stored());
    await expect(service.update(7, 4, { target: 3.5, name: 'Brighter' })).resolves.toMatchObject({ id: 4, name: 'Brighter', target: 3.5, metricId: 12 });
    goals.repository.findOne.mockResolvedValue(stored());
    await expect(service.update(7, 4, { logId: 5, measure: 'count', target: 20 })).resolves.toMatchObject({ metricId: null, logId: 5, logFieldId: null });
    goals.repository.findOne.mockResolvedValue(stored({ metricId: null, logId: 5, logFieldId: 9, measure: 'total' }));
    await expect(service.update(7, 4, { logFieldId: 10, span: 'dates', startsOn: '2026-01-01', endsOn: '2026-03-31' }))
      .resolves.toMatchObject({ logFieldId: 10, startsOn: '2026-01-01' });
    goals.repository.findOne.mockResolvedValue(stored({ span: 'dates', startsOn: '2026-01-01', endsOn: '2026-03-31' }));
    await expect(service.update(7, 4, { span: 'month' })).resolves.toMatchObject({ span: 'month', startsOn: null, endsOn: null });

    goals.repository.findOne.mockResolvedValue(stored());
    await expect(service.delete(7, 4)).resolves.toEqual({ success: true });
    expect(goals.repository.delete).toHaveBeenCalledWith({ id: 4 });
    goals.repository.findOne.mockResolvedValue(null);
    await expectApiError(service.update(7, 4, {}), NotFoundException, 'LIFE_GOAL_NOT_FOUND');
    await expectApiError(service.delete(7, 4), NotFoundException, 'LIFE_GOAL_NOT_FOUND');
  });

  it('fits a metric’s periods in a span as long as them or longer', () => {
    expect(spanHolds('year', 'day')).toBe(true);
    expect(spanHolds('month', 'week')).toBe(true);
    expect(spanHolds('week', 'month')).toBe(false);
    expect(spanHolds('quarter', 'year')).toBe(false);
    expect(spanHolds('dates', 'year')).toBe(true);
  });
});
