import type { components } from '../../src/generated/openapi';
import { fulfillApiError, fulfillJson, type RouteContext } from './mockApp.route-utils';
import type { MockLifeState } from './mockApp.routes.life';

type Schemas = components['schemas'];
export type MockLifeGoal = Schemas['LifeGoalResponseDto'];
type Draft = Schemas['CreateLifeGoalDto'];

const GOAL_LIMIT = 50;
const SPANS = ['day', 'week', 'month', 'quarter', 'year'];
const MEASURED_FIELDS = ['number', 'money', 'rating'];

/** A goal goes with its metric, log or field, as the table's cascades take it. */
function keptGoals(life: MockLifeState): MockLifeGoal[] {
  life.goals = (life.goals ?? []).filter((goal) => (goal.metricId === null || life.metrics.some((metric) => metric.id === goal.metricId))
    && (goal.logId === null || life.logs.some((log) => log.id === goal.logId))
    && (goal.logFieldId === null || life.logFields.some((field) => field.id === goal.logFieldId)));
  return life.goals;
}

/** The goal the API keeps after `draft`, or why it is refused, as `life-goals.service.ts` checks it. */
function checkedGoal(life: MockLifeState, draft: Draft): Omit<MockLifeGoal, 'id'> | { status: number; code: string } {
  const metricId = draft.metricId ?? null;
  const logId = draft.logId ?? null;
  if ((metricId === null) === (logId === null)) return { status: 400, code: 'LIFE_GOAL_INVALID' };
  const span = draft.span;
  const dates = span === 'dates' ? { startsOn: draft.startsOn ?? null, endsOn: draft.endsOn ?? null } : { startsOn: null, endsOn: null };
  if (span === 'dates' && (!dates.startsOn || !dates.endsOn || dates.endsOn < dates.startsOn)) return { status: 400, code: 'LIFE_DATES_INVALID' };
  let logFieldId = draft.logFieldId ?? null;
  if (metricId !== null) {
    const metric = life.metrics.find((item) => item.id === metricId);
    if (!metric) return { status: 404, code: 'LIFE_METRIC_NOT_FOUND' };
    const countable = metric.type === 'boolean' || (metric.target ?? null) !== null;
    const fits = span === 'dates' || SPANS.indexOf(metric.frequency) <= SPANS.indexOf(span);
    if (metric.type === 'choice' || metric.type === 'text' || (draft.measure === 'count' && !countable) || !fits) return { status: 400, code: 'LIFE_GOAL_INVALID' };
    logFieldId = null;
  } else {
    if (!life.logs.some((log) => log.id === logId)) return { status: 404, code: 'LIFE_LOG_NOT_FOUND' };
    const field = life.logFields.find((item) => item.id === logFieldId);
    if (draft.measure === 'count' ? logFieldId !== null : !field || field.logId !== logId || !MEASURED_FIELDS.includes(field.type)) {
      return { status: 400, code: 'LIFE_GOAL_INVALID' };
    }
  }
  return { name: draft.name?.trim() || null, metricId, logId, logFieldId, measure: draft.measure, comparison: draft.comparison, target: draft.target, span, ...dates };
}

const isRefusal = (value: object): value is { status: number; code: string } => 'code' in value;

/** `GET`, `POST /api/life/goals` and `PATCH`, `DELETE /api/life/goals/:id` as the API answers them (slice 12). */
export async function handleLifeGoalRoutes({ route, request, pathname, state }: RouteContext): Promise<boolean> {
  const life = state.life;
  const method = request.method();
  if (pathname === '/api/life/goals') {
    if (method === 'GET') {
      await fulfillJson(route, { goals: keptGoals(life), limit: GOAL_LIMIT });
      return true;
    }
    if (method !== 'POST') return false;
    if (keptGoals(life).length >= GOAL_LIMIT) {
      await fulfillApiError(route, 400, 'LIFE_GOAL_LIMIT_REACHED', 'Goal limit reached');
      return true;
    }
    const checked = checkedGoal(life, request.postDataJSON() as Draft);
    if (isRefusal(checked)) {
      await fulfillApiError(route, checked.status, checked.code, 'This goal cannot be measured');
      return true;
    }
    const goal = { id: Math.max(0, ...life.goals.map((item) => item.id)) + 1, ...checked };
    life.goals.push(goal);
    await fulfillJson(route, goal, { status: 201 });
    return true;
  }
  const match = /^\/api\/life\/goals\/(\d+)$/.exec(pathname);
  if (!match || (method !== 'PATCH' && method !== 'DELETE')) return false;
  const goal = keptGoals(life).find((item) => item.id === Number(match[1]));
  if (!goal) {
    await fulfillApiError(route, 404, 'LIFE_GOAL_NOT_FOUND', 'Goal not found');
    return true;
  }
  if (method === 'DELETE') {
    life.goals = life.goals.filter((item) => item.id !== goal.id);
    await fulfillJson(route, { success: true });
    return true;
  }
  const changes = request.postDataJSON() as Partial<Draft>;
  const subject = changes.metricId !== undefined || changes.logId !== undefined
    ? { metricId: changes.metricId ?? null, logId: changes.logId ?? null, logFieldId: changes.logFieldId ?? null }
    : { metricId: goal.metricId, logId: goal.logId, logFieldId: changes.logFieldId !== undefined ? changes.logFieldId : goal.logFieldId };
  const checked = checkedGoal(life, { ...goal, ...changes, ...subject } as Draft);
  if (isRefusal(checked)) {
    await fulfillApiError(route, checked.status, checked.code, 'This goal cannot be measured');
    return true;
  }
  Object.assign(goal, checked);
  await fulfillJson(route, goal);
  return true;
}
