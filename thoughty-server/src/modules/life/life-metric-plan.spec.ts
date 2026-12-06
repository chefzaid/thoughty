import { BadRequestException } from '@nestjs/common';
import type { ApiErrorCode } from '@/common/errors';
import { expectApiError } from '@/common/errors/api-error.test-helpers';
import { canBeHabit, canBePlanned, canHaveTarget, planOf, resolveMetricPlan, storedPlan, type LifeMetricPlanSubject } from './life-metric-plan';

const rating: LifeMetricPlanSubject = { definition: { type: 'rating', minValue: 1, maxValue: 5, unit: null, labels: [] }, frequency: 'month', direction: 'higher' };
const habit: LifeMetricPlanSubject = { definition: { type: 'boolean', minValue: 0, maxValue: 1, unit: null, labels: [] }, frequency: 'day', direction: 'higher' };
const days: LifeMetricPlanSubject = { definition: { type: 'number', minValue: 0, maxValue: 31, unit: 'days', labels: [] }, frequency: 'month', direction: 'higher' };
const none = { target: null, habit: false, plannedDays: [] };
const refuse = (work: () => unknown, code: ApiErrorCode) => expectApiError(Promise.resolve().then(work), BadRequestException, code);

describe('the metric plan (targets, habits and the typical week)', () => {
  it('says which metrics take a target, a habit and planned days', () => {
    expect(canHaveTarget('rating', 'higher')).toBe(true);
    expect(canHaveTarget('formula', 'lower')).toBe(true);
    expect(canHaveTarget('rating', 'neutral')).toBe(false);
    expect(canHaveTarget('boolean', 'higher')).toBe(false);
    expect(canHaveTarget('choice', 'higher')).toBe(false);
    expect(canBeHabit('boolean', 'week')).toBe(true);
    expect(canBeHabit('boolean', 'month')).toBe(false);
    expect(canBePlanned('boolean', 'day')).toBe(true);
    expect(canBePlanned('boolean', 'week')).toBe(false);
    expect(canBePlanned('log', 'year')).toBe(true);
    expect(canBePlanned('number', 'day')).toBe(false);
    expect(canBePlanned('rating', 'month')).toBe(false);
  });

  it('keeps a target the metric takes, and refuses one off its scale or on a metric without a better way', async () => {
    expect(resolveMetricPlan(rating, { target: 4 }, null)).toEqual({ target: 4, habit: false, plannedDays: [] });
    expect(resolveMetricPlan({ ...rating, definition: { ...rating.definition, type: 'formula', minValue: null, maxValue: null } }, { target: 42.5 }, null).target).toBe(42.5);
    await refuse(() => resolveMetricPlan(rating, { target: 6 }, null), 'LIFE_METRIC_TARGET_INVALID');
    await refuse(() => resolveMetricPlan(rating, { target: 3.5 }, null), 'LIFE_METRIC_TARGET_INVALID');
    await refuse(() => resolveMetricPlan({ ...rating, direction: 'neutral' }, { target: 4 }, null), 'LIFE_METRIC_TARGET_INVALID');
    await refuse(() => resolveMetricPlan({ ...rating, definition: { ...rating.definition, type: 'formula', minValue: null, maxValue: null } }, { target: 0.1234567 }, null), 'LIFE_METRIC_TARGET_INVALID');
    // A narrower range under a kept target is refused; a direction with no better way lets it go
    await refuse(() => resolveMetricPlan({ ...rating, definition: { ...rating.definition, maxValue: 3 } }, {}, { ...none, target: 4 }), 'LIFE_METRIC_TARGET_INVALID');
    expect(resolveMetricPlan({ ...rating, direction: 'neutral' }, {}, { ...none, target: 4 }).target).toBeNull();
    expect(resolveMetricPlan({ ...rating, direction: 'neutral' }, { target: null }, null).target).toBeNull();
    expect(resolveMetricPlan(rating, { target: null }, { ...none, target: 4 }).target).toBeNull();
  });

  it('makes a daily or weekly yes or no a habit, and lets it go once the metric changes', async () => {
    expect(resolveMetricPlan(habit, { habit: true }, null).habit).toBe(true);
    expect(resolveMetricPlan({ ...habit, frequency: 'week' }, {}, { ...none, habit: true }).habit).toBe(true);
    expect(resolveMetricPlan({ ...habit, frequency: 'month' }, {}, { ...none, habit: true }).habit).toBe(false);
    expect(resolveMetricPlan(rating, { habit: false }, null).habit).toBe(false);
    await refuse(() => resolveMetricPlan(rating, { habit: true }, null), 'LIFE_METRIC_HABIT_INVALID');
  });

  it('plans a daily yes or no or a count of days on days of the week, each once in order', async () => {
    expect(resolveMetricPlan(days, { plannedDays: [5, 1, 3, 1] }, null).plannedDays).toEqual([1, 3, 5]);
    expect(resolveMetricPlan(habit, { plannedDays: [6, 7] }, null).plannedDays).toEqual([6, 7]);
    expect(resolveMetricPlan(rating, { plannedDays: [] }, null).plannedDays).toEqual([]);
    expect(resolveMetricPlan({ ...days, frequency: 'day' }, {}, { ...none, plannedDays: [1] }).plannedDays).toEqual([]);
    await refuse(() => resolveMetricPlan(rating, { plannedDays: [1] }, null), 'LIFE_METRIC_PLAN_INVALID');
  });

  it('reads and writes the plan as the table keeps it', () => {
    expect(planOf({ target: '4.000000', habit: true, plannedDays: [1] })).toEqual({ target: 4, habit: true, plannedDays: [1] });
    expect(planOf({} as never)).toEqual(none);
    expect(storedPlan({ target: 4, habit: false, plannedDays: [2] })).toEqual({ target: '4', habit: false, plannedDays: [2] });
    expect(storedPlan(none)).toEqual({ target: null, habit: false, plannedDays: [] });
  });
});
