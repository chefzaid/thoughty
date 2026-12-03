import type { components } from '../../src/generated/openapi';
import { fulfillApiError, fulfillJson, type RouteContext } from './mockApp.route-utils';
import { handleLifeTemplateRoutes } from './mockApp.routes.lifeTemplates';

type Schemas = components['schemas'];
type LifeArea = Schemas['LifeAreaResponseDto'];
export type MockLifeArea = Omit<LifeArea, 'metricCount'>;
export type MockLifeSubArea = Schemas['LifeSubAreaResponseDto'];
export type MockLifeMetric = Omit<Schemas['LifeMetricResponseDto'], 'valueCount'>;
export type MockLifeValue = Schemas['LifeValueResponseDto'];
type MetricDraft = Schemas['CreateLifeMetricDto'] & { archived?: boolean };

/** The writer's Life tracking (ADR 0029), as the API keeps it; counts are worked out when answered. */
export interface MockLifeState {
  areas: MockLifeArea[];
  subAreas: MockLifeSubArea[];
  metrics: MockLifeMetric[];
  values: MockLifeValue[];
}

export type MockLifeOptions = Partial<MockLifeState>;

export const MOCK_LIFE_LIMITS = { areas: 50, subAreas: 20, metrics: 100 } as const;

export function createMockLifeState(options: MockLifeOptions = {}): MockLifeState {
  return structuredClone({ areas: [], subAreas: [], metrics: [], values: [], ...options });
}

const clean = (value: string | null | undefined) => (value?.trim() ? value.trim() : null);
const nextId = (items: readonly { id: number }[]) => Math.max(0, ...items.map((item) => item.id)) + 1;
const byPosition = <T extends { position: number; id: number }>(items: readonly T[]) => [...items].sort((a, b) => a.position - b.position || a.id - b.id);
const sameName = (left: string, right: string) => left.toLowerCase() === right.toLowerCase();

function areaOf(life: MockLifeState, area: MockLifeArea): LifeArea {
  return { ...area, metricCount: life.metrics.filter((metric) => metric.areaId === area.id && !metric.archived).length };
}

function metricOf(life: MockLifeState, metric: MockLifeMetric): Schemas['LifeMetricResponseDto'] {
  return { ...metric, valueCount: life.values.filter((value) => value.metricId === metric.id).length };
}

function detailOf(life: MockLifeState, area: MockLifeArea): Schemas['LifeAreaDetailResponseDto'] {
  return {
    area: areaOf(life, area),
    subAreas: byPosition(life.subAreas.filter((subArea) => subArea.areaId === area.id)),
    metrics: byPosition(life.metrics.filter((metric) => metric.areaId === area.id)).map((metric) => metricOf(life, metric)),
    limits: { subAreas: MOCK_LIFE_LIMITS.subAreas, metrics: MOCK_LIFE_LIMITS.metrics },
  };
}

/** Whether `ids` holds each of `existing` once, as the API asks of a new order. */
const exactOrder = (existing: readonly number[], ids: readonly number[]) =>
  ids.length === existing.length && new Set(ids).size === ids.length && ids.every((id) => existing.includes(id));

/** The definition the API settles on: a rating has a whole scale (1 to 5 by default) and no unit; a number has no labels. */
function definitionOf(draft: MetricDraft, base?: MockLifeMetric): Pick<MockLifeMetric, 'type' | 'minValue' | 'maxValue' | 'unit' | 'labels'> | null {
  const type = draft.type ?? base?.type ?? 'rating';
  const keep = base?.type === type;
  const pick = <K extends 'minValue' | 'maxValue' | 'unit'>(key: K, fallback: MockLifeMetric[K]) =>
    (draft[key] === undefined ? (keep ? base[key] : fallback) : draft[key]) as MockLifeMetric[K];
  if (type === 'rating') {
    const minValue = pick('minValue', 1) ?? 1;
    const maxValue = pick('maxValue', 5) ?? 5;
    const labels = (draft.labels ?? (keep ? base.labels : [])).filter((label) => label.value >= minValue && label.value <= maxValue);
    const valid = Number.isInteger(minValue) && Number.isInteger(maxValue) && minValue < maxValue && maxValue - minValue <= 100;
    return valid ? { type, minValue, maxValue, unit: null, labels: [...labels].sort((a, b) => a.value - b.value) } : null;
  }
  const minValue = pick('minValue', null);
  const maxValue = pick('maxValue', null);
  if ((draft.labels?.length ?? 0) > 0 || (minValue !== null && maxValue !== null && minValue > maxValue)) return null;
  return { type, minValue, maxValue, unit: clean(pick('unit', null)), labels: [] };
}

const fits = (metric: Pick<MockLifeMetric, 'type' | 'minValue' | 'maxValue'>, value: number) =>
  (metric.type !== 'rating' || Number.isInteger(value))
  && (metric.minValue === null || value >= metric.minValue)
  && (metric.maxValue === null || value <= metric.maxValue);

const PERIOD = { month: /^\d{4}-(0[1-9]|1[0-2])$/, year: /^\d{4}$/ } as const;

type Handler = (context: RouteContext, match: RegExpExecArray) => Promise<void>;

const areaRoutes: [string, RegExp, Handler][] = [
  ['GET', /^\/api\/life\/areas$/, async ({ route, state }) => {
    await fulfillJson(route, { areas: byPosition(state.life.areas).map((area) => areaOf(state.life, area)), limit: MOCK_LIFE_LIMITS.areas });
  }],
  ['POST', /^\/api\/life\/areas$/, async ({ route, request, state }) => {
    const draft = request.postDataJSON() as Schemas['CreateLifeAreaDto'];
    const life = state.life;
    if (life.areas.length >= MOCK_LIFE_LIMITS.areas) return fulfillApiError(route, 400, 'LIFE_AREA_LIMIT_REACHED', 'Area limit reached');
    if (life.areas.some((area) => sameName(area.name, draft.name.trim()))) return fulfillApiError(route, 409, 'LIFE_AREA_NAME_TAKEN', 'An area with this name already exists');
    const now = new Date().toISOString();
    const area: MockLifeArea = {
      id: nextId(life.areas), name: draft.name.trim(), icon: clean(draft.icon), color: clean(draft.color)?.toUpperCase() ?? null,
      description: clean(draft.description), position: Math.max(-1, ...life.areas.map((item) => item.position)) + 1, archived: false, createdAt: now, updatedAt: now,
    };
    life.areas.push(area);
    await fulfillJson(route, areaOf(life, area), { status: 201 });
  }],
  ['PUT', /^\/api\/life\/areas\/order$/, async ({ route, request, state }) => {
    const { ids } = request.postDataJSON() as { ids: number[] };
    if (!exactOrder(state.life.areas.map((area) => area.id), ids)) return fulfillApiError(route, 400, 'LIFE_ORDER_INVALID', 'The new order must list every item once');
    for (const area of state.life.areas) area.position = ids.indexOf(area.id);
    await fulfillJson(route, { areas: byPosition(state.life.areas).map((area) => areaOf(state.life, area)), limit: MOCK_LIFE_LIMITS.areas });
  }],
];

const areaItemRoutes: [string, RegExp, (context: RouteContext, area: MockLifeArea) => Promise<void>][] = [
  ['GET', /^\/api\/life\/areas\/(\d+)$/, async ({ route, state }, area) => fulfillJson(route, detailOf(state.life, area))],
  ['PATCH', /^\/api\/life\/areas\/(\d+)$/, async ({ route, request, state }, area) => {
    const changes = request.postDataJSON() as Schemas['UpdateLifeAreaDto'];
    const name = changes.name?.trim() ?? area.name;
    if (state.life.areas.some((other) => other.id !== area.id && sameName(other.name, name))) return fulfillApiError(route, 409, 'LIFE_AREA_NAME_TAKEN', 'An area with this name already exists');
    Object.assign(area, {
      name,
      ...(changes.icon === undefined ? {} : { icon: clean(changes.icon) }),
      ...(changes.color === undefined ? {} : { color: clean(changes.color)?.toUpperCase() ?? null }),
      ...(changes.description === undefined ? {} : { description: clean(changes.description) }),
      ...(changes.archived === undefined ? {} : { archived: changes.archived }),
      updatedAt: new Date().toISOString(),
    });
    await fulfillJson(route, areaOf(state.life, area));
  }],
  ['DELETE', /^\/api\/life\/areas\/(\d+)$/, async ({ route, state }, area) => {
    const life = state.life;
    const metricIds = new Set(life.metrics.filter((metric) => metric.areaId === area.id).map((metric) => metric.id));
    life.areas = life.areas.filter((item) => item.id !== area.id);
    life.subAreas = life.subAreas.filter((item) => item.areaId !== area.id);
    life.metrics = life.metrics.filter((item) => !metricIds.has(item.id));
    life.values = life.values.filter((item) => !metricIds.has(item.metricId));
    await fulfillJson(route, { success: true });
  }],
  ['POST', /^\/api\/life\/areas\/(\d+)\/sub-areas$/, async ({ route, request, state }, area) => {
    const { name } = request.postDataJSON() as { name: string };
    const siblings = state.life.subAreas.filter((subArea) => subArea.areaId === area.id);
    if (siblings.length >= MOCK_LIFE_LIMITS.subAreas) return fulfillApiError(route, 400, 'LIFE_SUB_AREA_LIMIT_REACHED', 'Sub-area limit reached for this area');
    if (siblings.some((subArea) => sameName(subArea.name, name.trim()))) return fulfillApiError(route, 409, 'LIFE_SUB_AREA_NAME_TAKEN', 'A sub-area with this name already exists in this area');
    const subArea = { id: nextId(state.life.subAreas), areaId: area.id, name: name.trim(), position: siblings.length };
    state.life.subAreas.push(subArea);
    await fulfillJson(route, subArea, { status: 201 });
  }],
  ['POST', /^\/api\/life\/areas\/(\d+)\/metrics$/, async ({ route, request, state }, area) => {
    const draft = request.postDataJSON() as MetricDraft;
    const life = state.life;
    const siblings = life.metrics.filter((metric) => metric.areaId === area.id);
    if (siblings.length >= MOCK_LIFE_LIMITS.metrics) return fulfillApiError(route, 400, 'LIFE_METRIC_LIMIT_REACHED', 'Metric limit reached for this area');
    if (draft.subAreaId && !life.subAreas.some((subArea) => subArea.id === draft.subAreaId && subArea.areaId === area.id)) return fulfillApiError(route, 404, 'LIFE_SUB_AREA_NOT_FOUND', 'Sub-area not found in this area');
    const definition = definitionOf(draft);
    if (!definition) return fulfillApiError(route, 400, 'LIFE_METRIC_SCALE_INVALID', 'This scale or range is not valid for the metric');
    if (siblings.some((metric) => sameName(metric.name, draft.name.trim()))) return fulfillApiError(route, 409, 'LIFE_METRIC_NAME_TAKEN', 'A metric with this name already exists in this area');
    const metric: MockLifeMetric = {
      id: nextId(life.metrics), areaId: area.id, subAreaId: draft.subAreaId ?? null, name: draft.name.trim(), helpText: clean(draft.helpText),
      frequency: draft.frequency, direction: draft.direction ?? 'higher', ...definition,
      position: Math.max(-1, ...siblings.map((item) => item.position)) + 1, archived: false,
    };
    life.metrics.push(metric);
    await fulfillJson(route, metricOf(life, metric), { status: 201 });
  }],
  ['PUT', /^\/api\/life\/areas\/(\d+)\/metrics\/order$/, async ({ route, request, state }, area) => {
    const { ids } = request.postDataJSON() as { ids: number[] };
    const metrics = state.life.metrics.filter((metric) => metric.areaId === area.id);
    if (!exactOrder(metrics.map((metric) => metric.id), ids)) return fulfillApiError(route, 400, 'LIFE_ORDER_INVALID', 'The new order must list every item once');
    for (const metric of metrics) metric.position = ids.indexOf(metric.id);
    await fulfillJson(route, detailOf(state.life, area));
  }],
  ['GET', /^\/api\/life\/areas\/(\d+)\/values$/, async ({ route, state }, area) => {
    const metrics = byPosition(state.life.metrics.filter((metric) => metric.areaId === area.id));
    const values = metrics.flatMap((metric) => state.life.values
      .filter((value) => value.metricId === metric.id)
      .sort((left, right) => left.period.localeCompare(right.period)));
    await fulfillJson(route, { values });
  }],
];

const subAreaRoutes: [string, (context: RouteContext, subArea: MockLifeSubArea) => Promise<void>][] = [
  ['PATCH', async ({ route, request, state }, subArea) => {
    const name = (request.postDataJSON() as { name: string }).name.trim();
    if (state.life.subAreas.some((other) => other.areaId === subArea.areaId && other.id !== subArea.id && sameName(other.name, name))) {
      return fulfillApiError(route, 409, 'LIFE_SUB_AREA_NAME_TAKEN', 'A sub-area with this name already exists in this area');
    }
    subArea.name = name;
    await fulfillJson(route, subArea);
  }],
  ['DELETE', async ({ route, state }, subArea) => {
    state.life.subAreas = state.life.subAreas.filter((item) => item.id !== subArea.id);
    for (const metric of state.life.metrics) if (metric.subAreaId === subArea.id) metric.subAreaId = null;
    await fulfillJson(route, { success: true });
  }],
];

async function updateMetric({ route, request, state }: RouteContext, metric: MockLifeMetric): Promise<void> {
  const changes = request.postDataJSON() as Partial<MetricDraft>;
  const life = state.life;
  const values = life.values.filter((value) => value.metricId === metric.id);
  const typeChanges = changes.type !== undefined && changes.type !== metric.type;
  if (values.length > 0 && (typeChanges || (changes.frequency !== undefined && changes.frequency !== metric.frequency))) {
    return fulfillApiError(route, 409, 'LIFE_METRIC_HAS_VALUES', 'A metric with values cannot change its type or frequency');
  }
  const definition = definitionOf({ ...changes, type: changes.type ?? metric.type } as MetricDraft, metric);
  if (!definition) return fulfillApiError(route, 400, 'LIFE_METRIC_SCALE_INVALID', 'This scale or range is not valid for the metric');
  if (values.some((value) => value.value !== null && !fits(definition, value.value))) {
    return fulfillApiError(route, 409, 'LIFE_METRIC_VALUES_OUT_OF_RANGE', 'Some of the metric’s values fall outside this range');
  }
  const name = changes.name?.trim() ?? metric.name;
  if (life.metrics.some((other) => other.areaId === metric.areaId && other.id !== metric.id && sameName(other.name, name))) {
    return fulfillApiError(route, 409, 'LIFE_METRIC_NAME_TAKEN', 'A metric with this name already exists in this area');
  }
  Object.assign(metric, {
    ...definition,
    name,
    ...(changes.frequency === undefined ? {} : { frequency: changes.frequency }),
    ...(changes.subAreaId === undefined ? {} : { subAreaId: changes.subAreaId }),
    ...(changes.helpText === undefined ? {} : { helpText: clean(changes.helpText) }),
    ...(changes.direction === undefined ? {} : { direction: changes.direction }),
    ...(changes.archived === undefined ? {} : { archived: changes.archived }),
  });
  await fulfillJson(route, metricOf(life, metric));
}

async function setValue({ route, request, state }: RouteContext, metric: MockLifeMetric, period: string): Promise<void> {
  if (metric.archived) return fulfillApiError(route, 409, 'LIFE_METRIC_ARCHIVED', 'An archived metric keeps its values as they are');
  if (!PERIOD[metric.frequency].test(period)) return fulfillApiError(route, 400, 'LIFE_PERIOD_INVALID', 'This period does not match the metric’s frequency');
  const body = request.postDataJSON() as Schemas['SetLifeValueDto'];
  const notApplicable = body.notApplicable === true;
  const value = notApplicable ? null : body.value ?? null;
  if (value !== null && !fits(metric, value)) return fulfillApiError(route, 400, 'LIFE_VALUE_OUT_OF_RANGE', 'This value is outside the metric’s scale or range');
  const saved = { metricId: metric.id, period, value, notApplicable };
  state.life.values = [...state.life.values.filter((item) => item.metricId !== metric.id || item.period !== period), saved];
  await fulfillJson(route, saved);
}

/** `/api/life` as the API answers it (ADR 0029): each writer's areas, sub-areas, metrics and values, by their own rules. */
export async function handleLifeRoutes(context: RouteContext): Promise<boolean> {
  const { route, request, pathname, state } = context;
  if (!pathname.startsWith('/api/life/')) return false;
  if (await handleLifeTemplateRoutes(context)) return true;
  const method = request.method();

  for (const [verb, pattern, handle] of areaRoutes) {
    const match = pattern.exec(pathname);
    if (verb === method && match) {
      await handle(context, match);
      return true;
    }
  }
  for (const [verb, pattern, handle] of areaItemRoutes) {
    const match = pattern.exec(pathname);
    if (verb !== method || !match) continue;
    const area = state.life.areas.find((item) => item.id === Number(match[1]));
    if (area) await handle(context, area);
    else await fulfillApiError(route, 404, 'LIFE_AREA_NOT_FOUND', 'Life area not found');
    return true;
  }

  const subAreaMatch = /^\/api\/life\/sub-areas\/(\d+)$/.exec(pathname);
  const subAreaHandler = subAreaRoutes.find(([verb]) => verb === method)?.[1];
  if (subAreaMatch && subAreaHandler) {
    const subArea = state.life.subAreas.find((item) => item.id === Number(subAreaMatch[1]));
    if (subArea) await subAreaHandler(context, subArea);
    else await fulfillApiError(route, 404, 'LIFE_SUB_AREA_NOT_FOUND', 'Sub-area not found in this area');
    return true;
  }

  const metricMatch = /^\/api\/life\/metrics\/(\d+)(?:\/values\/([^/]+))?$/.exec(pathname);
  if (!metricMatch) return false;
  const metric = state.life.metrics.find((item) => item.id === Number(metricMatch[1]));
  if (!metric) {
    await fulfillApiError(route, 404, 'LIFE_METRIC_NOT_FOUND', 'Metric not found');
    return true;
  }
  const period = metricMatch[2] === undefined ? null : decodeURIComponent(metricMatch[2]);
  if (period === null && method === 'PATCH') await updateMetric(context, metric);
  else if (period === null && method === 'DELETE') {
    state.life.metrics = state.life.metrics.filter((item) => item.id !== metric.id);
    state.life.values = state.life.values.filter((item) => item.metricId !== metric.id);
    await fulfillJson(route, { success: true });
  } else if (period !== null && method === 'PUT') await setValue(context, metric, period);
  else if (period !== null && method === 'DELETE') {
    state.life.values = state.life.values.filter((item) => item.metricId !== metric.id || item.period !== period);
    await fulfillJson(route, { success: true });
  } else return false;
  return true;
}
