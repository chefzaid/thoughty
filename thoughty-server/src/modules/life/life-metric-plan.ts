import { BadRequestException } from '@nestjs/common';
import { apiError } from '@/common/errors';
import type { LifeMetric, LifeMetricDirection, LifeMetricFrequency, LifeMetricType } from '@/database/entities';
import { holdsNumbers, numberOf, valueFits, type LifeMetricDefinition } from './life-metric-definition';

/** What a metric aims for (ADR 0029 › Goals, targets and habits): its target, whether it is a habit, and its days in the typical week. */
export interface LifeMetricPlan {
  target: number | null;
  habit: boolean;
  plannedDays: number[];
}

/** What the plan is checked against: the metric as it will be once saved. */
export interface LifeMetricPlanSubject {
  definition: LifeMetricDefinition;
  frequency: LifeMetricFrequency;
  direction: LifeMetricDirection;
}

type PlanChanges = Partial<{ target: number | null; habit: boolean; plannedDays: number[] }>;

/** A metric holding numbers, other than yes or no (whose aim is yes), and with a better way, has a target. */
export const canHaveTarget = (type: LifeMetricType, direction: LifeMetricDirection): boolean =>
  holdsNumbers(type) && type !== 'boolean' && direction !== 'neutral';

/** A yes or no tracked daily or weekly can be a habit. */
export const canBeHabit = (type: LifeMetricType, frequency: LifeMetricFrequency): boolean =>
  type === 'boolean' && (frequency === 'day' || frequency === 'week');

/**
 * A typical week plans a daily yes or no (yes on its days), or a number of days counted weekly or less often (as many
 * as its days in each period): a number, a counter, a log or a formula metric.
 */
export const canBePlanned = (type: LifeMetricType, frequency: LifeMetricFrequency): boolean =>
  (type === 'boolean' && frequency === 'day') || (['number', 'counter', 'log', 'formula'].includes(type) && frequency !== 'day');

/** The plan a metric has now. */
export function planOf(metric: Pick<LifeMetric, 'target' | 'habit' | 'plannedDays'>): LifeMetricPlan {
  return { target: numberOf(metric.target ?? null), habit: metric.habit ?? false, plannedDays: metric.plannedDays ?? [] };
}

/**
 * The plan after `changes`, from `current` (none for a new metric), for the metric as it will be. Each part given to a
 * metric that cannot take it is refused (`400 LIFE_METRIC_TARGET_INVALID`, `LIFE_METRIC_HABIT_INVALID`,
 * `LIFE_METRIC_PLAN_INVALID`); a part kept from before is let go once the metric's type, frequency or direction no longer
 * takes it, as a roll-up is. A target is a value the metric takes (a formula's any number), so a range narrowed under it
 * is refused too.
 */
export function resolveMetricPlan(subject: LifeMetricPlanSubject, changes: PlanChanges, current: LifeMetricPlan | null): LifeMetricPlan {
  const { definition, frequency, direction } = subject;
  const type = definition.type;
  const given = <K extends keyof PlanChanges>(key: K) => changes[key] !== undefined;

  let target = given('target') ? changes.target ?? null : current?.target ?? null;
  if (!canHaveTarget(type, direction)) {
    if (given('target') && changes.target !== null) throw apiError(BadRequestException, 'LIFE_METRIC_TARGET_INVALID');
    target = null;
  } else if (target !== null && !targetFits(definition, target)) {
    throw apiError(BadRequestException, 'LIFE_METRIC_TARGET_INVALID');
  }

  let habit = given('habit') ? changes.habit! : current?.habit ?? false;
  if (!canBeHabit(type, frequency)) {
    if (given('habit') && changes.habit) throw apiError(BadRequestException, 'LIFE_METRIC_HABIT_INVALID');
    habit = false;
  }

  let plannedDays = given('plannedDays') ? [...new Set(changes.plannedDays)].sort((left, right) => left - right) : current?.plannedDays ?? [];
  if (!canBePlanned(type, frequency)) {
    if (given('plannedDays') && plannedDays.length > 0) throw apiError(BadRequestException, 'LIFE_METRIC_PLAN_INVALID');
    plannedDays = [];
  }
  return { target, habit, plannedDays };
}

/** Whether a target is a value the metric takes: within its range, a whole step on a scale; any number for a formula. */
function targetFits(definition: LifeMetricDefinition, target: number): boolean {
  if (definition.type === 'formula') return Number.isFinite(target) && Number(target.toFixed(6)) === target;
  return valueFits(definition, target);
}

/** The plan as the table keeps it. */
export function storedPlan(plan: LifeMetricPlan): Pick<LifeMetric, 'target' | 'habit' | 'plannedDays'> {
  return { target: plan.target === null ? null : String(plan.target), habit: plan.habit, plannedDays: plan.plannedDays };
}
