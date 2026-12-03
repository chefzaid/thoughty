import type { components } from '../../src/generated/openapi';
import { definitionOf, fits, type MetricDraft } from './mockApp.life-definitions';
import { fulfillApiError, fulfillJson, type RouteContext } from './mockApp.route-utils';
import type { MockAppState } from './mockApp.shared';
import type { MockLifeMetric, MockLifeState } from './mockApp.routes.life';

type Schemas = components['schemas'];
export type MockLifeScale = Omit<Schemas['LifeScaleResponseDto'], 'metricCount'>;
type Dates = Pick<Schemas['LifeMetricResponseDto'], 'startsOn' | 'endsOn' | 'eraId'>;
/** Dates as kept: none unless given. */
type KeptDates = Partial<Dates>;
type Definition = NonNullable<ReturnType<typeof definitionOf>>;

export const MOCK_LIFE_SCALE_LIMIT = 50;
const sameName = (left: string, right: string) => left.toLowerCase() === right.toLowerCase();
const nextId = (items: readonly { id: number }[]) => Math.max(0, ...items.map((item) => item.id)) + 1;

/** A coded refusal, as the API answers it. */
export interface MockRefusal {
  readonly status: number;
  readonly code: string;
}

/**
 * The dates after `changes`, as `resolveLifeDates` settles them: a life era's first and last days, typed days, or the
 * ones kept; a refusal for another writer's era or an end before the start.
 */
export function mockDates(state: MockAppState, current: KeptDates | null, changes: Partial<Dates>): Dates | MockRefusal {
  if (changes.eraId) {
    const era = state.lifeEras.find((item) => item.id === changes.eraId);
    return era ? { startsOn: era.startDate, endsOn: era.endDate, eraId: era.id } : { status: 404, code: 'LIFE_ERA_NOT_FOUND' };
  }
  const typed = changes.startsOn !== undefined || changes.endsOn !== undefined;
  const dates = {
    startsOn: changes.startsOn !== undefined ? changes.startsOn : current?.startsOn ?? null,
    endsOn: changes.endsOn !== undefined ? changes.endsOn : current?.endsOn ?? null,
    eraId: typed || changes.eraId === null ? null : current?.eraId ?? null,
  };
  return dates.startsOn && dates.endsOn && dates.startsOn > dates.endsOn ? { status: 400, code: 'LIFE_DATES_INVALID' } : dates;
}

/** A rating given a preset (or keeping one) takes its scale and words; another type follows none. */
export function mockScaledDefinition(
  life: MockLifeState,
  draft: Partial<MetricDraft>,
  base?: MockLifeMetric,
): { definition: Definition; scaleId: number | null } | MockRefusal {
  const type = draft.type ?? base?.type ?? 'rating';
  const scaleId = draft.scaleId !== undefined ? draft.scaleId : base?.scaleId ?? null;
  if (scaleId === null || (draft.scaleId === undefined && type !== 'rating')) {
    const definition = definitionOf({ ...draft, type }, base);
    return definition ? { definition, scaleId: null } : { status: 400, code: 'LIFE_METRIC_SCALE_INVALID' };
  }
  if (type !== 'rating') return { status: 400, code: 'LIFE_METRIC_SCALE_INVALID' };
  const scale = life.scales.find((item) => item.id === scaleId);
  if (!scale) return { status: 404, code: 'LIFE_SCALE_NOT_FOUND' };
  return { definition: { type, minValue: scale.minValue, maxValue: scale.maxValue, unit: null, labels: scale.labels }, scaleId };
}

export const refused = (value: object): value is MockRefusal => 'code' in value;

/** The day before a day (`YYYY-MM-DD`). */
function dayBefore(day: string): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
}

/** `POST /api/life/metrics/:id/successor`: the old metric archived and ending the day before, the new one in its place. */
export async function succeedMockMetric(
  { route, request, state }: RouteContext,
  metric: MockLifeMetric,
  answer: (item: MockLifeMetric) => Schemas['LifeMetricResponseDto'],
): Promise<void> {
  const life = state.life;
  const draft = request.postDataJSON() as Schemas['SucceedLifeMetricDto'];
  if (metric.archived) return fulfillApiError(route, 409, 'LIFE_METRIC_ARCHIVED', 'An archived metric keeps its values as they are');
  if (life.metrics.some((item) => item.replacesMetricId === metric.id)) return fulfillApiError(route, 409, 'LIFE_METRIC_SUCCEEDED', 'This metric already has a successor');
  if ((metric.startsOn && draft.startsOn <= metric.startsOn) || (draft.endsOn && draft.endsOn < draft.startsOn)) {
    return fulfillApiError(route, 400, 'LIFE_DATES_INVALID', 'These dates are not valid');
  }
  const scaled = mockScaledDefinition(life, draft);
  if (refused(scaled)) return fulfillApiError(route, scaled.status, scaled.code, 'This scale is not valid for the metric');
  const name = draft.name.trim();
  if (life.metrics.some((item) => item.areaId === metric.areaId && item.id !== metric.id && !item.archived && sameName(item.name, name))) {
    return fulfillApiError(route, 409, 'LIFE_METRIC_NAME_TAKEN', 'A metric with this name already exists in this area');
  }
  Object.assign(metric, { archived: true, endsOn: metric.endsOn && metric.endsOn < draft.startsOn ? metric.endsOn : dayBefore(draft.startsOn), eraId: null });
  const successor: MockLifeMetric = {
    id: nextId(life.metrics), areaId: metric.areaId, subAreaId: draft.subAreaId === undefined ? metric.subAreaId : draft.subAreaId, name,
    helpText: draft.helpText?.trim() || null, frequency: draft.frequency, direction: draft.direction ?? 'higher', ...scaled.definition,
    scaleId: scaled.scaleId, startsOn: draft.startsOn, endsOn: draft.endsOn ?? null, eraId: null, replacesMetricId: metric.id,
    position: metric.position, archived: false,
  };
  life.metrics.push(successor);
  await fulfillJson(route, { predecessor: answer(metric), successor: answer(successor) }, { status: 201 });
}

/** The ratings that follow a preset take its scale and words again. */
function followScale(life: MockLifeState, scale: MockLifeScale): void {
  for (const metric of life.metrics.filter((item) => item.scaleId === scale.id)) {
    Object.assign(metric, { minValue: scale.minValue, maxValue: scale.maxValue, labels: scale.labels });
  }
}

const scaleOf = (life: MockLifeState, scale: MockLifeScale): Schemas['LifeScaleResponseDto'] =>
  ({ ...scale, metricCount: life.metrics.filter((metric) => metric.scaleId === scale.id).length });
const byName = (scales: readonly MockLifeScale[]) => [...scales].sort((left, right) => left.name.localeCompare(right.name) || left.id - right.id);
const validScale = (scale: Pick<MockLifeScale, 'minValue' | 'maxValue' | 'labels'>) =>
  Number.isInteger(scale.minValue) && Number.isInteger(scale.maxValue) && scale.minValue < scale.maxValue && scale.maxValue - scale.minValue <= 100
  && scale.labels.every((label) => label.value >= scale.minValue && label.value <= scale.maxValue);

/** `/api/life/scales` as the API answers it (ADR 0029 › Scales and labels). */
export async function handleLifeScaleRoutes({ route, request, pathname, state }: RouteContext): Promise<boolean> {
  const life = state.life;
  const method = request.method();
  if (pathname === '/api/life/scales') {
    if (method === 'GET') {
      await fulfillJson(route, { scales: byName(life.scales).map((scale) => scaleOf(life, scale)), limit: MOCK_LIFE_SCALE_LIMIT });
      return true;
    }
    if (method !== 'POST') return false;
    const draft = request.postDataJSON() as Schemas['CreateLifeScaleDto'];
    if (!validScale(draft)) await fulfillApiError(route, 400, 'LIFE_METRIC_SCALE_INVALID', 'This scale is not valid');
    else if (life.scales.length >= MOCK_LIFE_SCALE_LIMIT) await fulfillApiError(route, 400, 'LIFE_SCALE_LIMIT_REACHED', 'Scale limit reached');
    else if (life.scales.some((scale) => sameName(scale.name, draft.name.trim()))) await fulfillApiError(route, 409, 'LIFE_SCALE_NAME_TAKEN', 'A scale with this name already exists');
    else {
      const scale = { id: nextId(life.scales), name: draft.name.trim(), minValue: draft.minValue, maxValue: draft.maxValue, labels: [...draft.labels].sort((a, b) => a.value - b.value) };
      life.scales.push(scale);
      await fulfillJson(route, scaleOf(life, scale), { status: 201 });
    }
    return true;
  }
  const match = /^\/api\/life\/scales\/(\d+)$/.exec(pathname);
  if (!match || (method !== 'PATCH' && method !== 'DELETE')) return false;
  const scale = life.scales.find((item) => item.id === Number(match[1]));
  if (!scale) {
    await fulfillApiError(route, 404, 'LIFE_SCALE_NOT_FOUND', 'Scale not found');
    return true;
  }
  if (method === 'DELETE') {
    life.scales = life.scales.filter((item) => item.id !== scale.id);
    for (const metric of life.metrics) if (metric.scaleId === scale.id) metric.scaleId = null;
    await fulfillJson(route, { success: true });
    return true;
  }
  const changes = request.postDataJSON() as Partial<Schemas['CreateLifeScaleDto']>;
  const next = { ...scale, ...changes, name: changes.name?.trim() ?? scale.name };
  const followers = new Set(life.metrics.filter((metric) => metric.scaleId === scale.id).map((metric) => metric.id));
  if (!validScale(next)) await fulfillApiError(route, 400, 'LIFE_METRIC_SCALE_INVALID', 'This scale is not valid');
  else if (life.scales.some((item) => item.id !== scale.id && sameName(item.name, next.name))) await fulfillApiError(route, 409, 'LIFE_SCALE_NAME_TAKEN', 'A scale with this name already exists');
  else if (life.values.some((value) => followers.has(value.metricId) && value.value !== null && !fits({ ...next, type: 'rating', labels: [] }, value.value))) {
    await fulfillApiError(route, 409, 'LIFE_METRIC_VALUES_OUT_OF_RANGE', 'Some of the metric’s values fall outside this range or these options');
  } else {
    Object.assign(scale, next, { labels: [...next.labels].sort((a, b) => a.value - b.value) });
    followScale(life, scale);
    await fulfillJson(route, scaleOf(life, scale));
  }
  return true;
}
