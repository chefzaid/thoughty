import type { components } from '../../src/generated/openapi';
import { fits, mockPlan, periodFits, type MetricDraft } from './mockApp.life-definitions';
import { fulfillApiError, fulfillJson, type RouteContext } from './mockApp.route-utils';
import { handleLifeScaleRoutes, mockDates, mockScaledDefinition, refused, succeedMockMetric, type MockLifeScale } from './mockApp.routes.lifeScales';
import { handleLifeLinkRoutes, type MockCheckInReminder, type MockLifeEntryLink } from './mockApp.routes.lifeLinks';
import { handleLifeLogRoutes, removeMockLogs, type MockLifeLog, type MockLifeLogField, type MockLifeLogItem } from './mockApp.routes.lifeLogs';
import { handleLifeTemplateRoutes } from './mockApp.routes.lifeTemplates';
import { mockCounterSources, mockIsCounted, mockValuesWithCounts, type MockLifeReflection } from './mockApp.routes.lifeCounters';
import { mockFormula, mockReadByFormula } from './mockApp.routes.lifeFormulas';
import { handleLifeInputRoutes, mockAreaReadElsewhere, mockIsFed, mockLogFeed, mockReadElsewhere, mockRollup, mockValuesWithFeeds } from './mockApp.routes.lifeRollups';
import { writersWeekOf } from './mockApp.routes.writers-calendar';
import type { MockAppState } from './mockApp.shared';
import { handleLifeValueBatchRoutes } from './mockApp.routes.lifeValuesBatch';
import { handleLifeGoalRoutes, type MockLifeGoal } from './mockApp.routes.lifeGoals';
import { handleLifeDashboardRoutes, type MockLifeDashboard } from './mockApp.routes.lifeDashboards';
import { handleLifeEventRoutes, type MockLifeEvent } from './mockApp.routes.lifeEvents';
import { handleLifeOutlookRoutes, type MockLifeOutlook } from './mockApp.routes.lifeOutlooks';

type Schemas = components['schemas'];
type LifeArea = Schemas['LifeAreaResponseDto'];
type LifeMetric = Schemas['LifeMetricResponseDto'];
/** The dates an area or a metric is tracked between, and the life era they follow: none unless given. */
type Dated = 'startsOn' | 'endsOn' | 'eraId';
/** An area's diary and tags (slice 7): none unless given. */
type Linked = 'diaryId' | 'tags';
/** How much an area or a metric counts in the scores (slice 13): 1 unless given. */
type Weighted = 'scoreWeight';
type Sensitive = 'sensitive';
export type MockLifeArea = Omit<LifeArea, 'metricCount' | Dated | Linked | Weighted | Sensitive> & Partial<Pick<LifeArea, Dated | Linked | Weighted | Sensitive>>;
export type MockLifeSubArea = Schemas['LifeSubAreaResponseDto'];
/** What a counter counts (slice 8): nothing unless given. */
type Counted = 'counterTags' | 'counterPersonIds' | 'counterGroups';
/** What slice 10 adds: a roll-up, and a log metric's log, field and optional category filter. */
type Fed = 'rollup' | 'logId' | 'logFieldId' | 'logFilterFieldId' | 'logFilterValue';
/** What slice 12 adds: a target, a habit and the days of the week planned. */
type Planned = 'target' | 'habit' | 'plannedDays';
/** A metric as kept; its dates, scale preset, the metric it succeeds, a counter's sources, a formula, a roll-up and a log are none unless given. */
export type MockLifeMetric = Omit<LifeMetric, 'valueCount' | 'replacedByMetricId' | Dated | 'scaleId' | 'replacesMetricId' | 'checkIn' | Counted | 'formula' | Fed | Planned | Weighted | 'step'>
  & Partial<Pick<LifeMetric, Dated | 'scaleId' | 'replacesMetricId' | 'checkIn' | Counted | 'formula' | Fed | Planned | Weighted | 'step'>>;
/** A value as kept: typed, never counted (a counter's counts are worked out from the entries when answered). */
export type MockLifeValue = Omit<Schemas['LifeValueResponseDto'], 'counted'> & { counted?: boolean };

/** The writer's Life tracking (ADR 0029), as the API keeps it; counts are worked out when answered. */
export interface MockLifeState {
  areas: MockLifeArea[];
  subAreas: MockLifeSubArea[];
  metrics: MockLifeMetric[];
  values: MockLifeValue[];
  scales: MockLifeScale[];
  /** The areas' logs, their fields and items (slice 6). */
  logs: MockLifeLog[];
  logFields: MockLifeLogField[];
  logItems: MockLifeLogItem[];
  /** Notes on values, and the check-in reminder (slice 7). */
  entryLinks: MockLifeEntryLink[];
  checkInReminder: MockCheckInReminder;
  /** The check-ins' reflections (slice 8). */
  reflections: MockLifeReflection[];
  /** The goals on metrics and logs (slice 12). */
  goals: MockLifeGoal[];
  /** The dashboards, each with its widgets (slice 13). */
  dashboards: MockLifeDashboard[];
  /** The entries marked as life events (slice 14). */
  events: MockLifeEvent[];
  /** Each year's hopes and intentions (slice 14b). */
  outlooks: MockLifeOutlook[];
}

export type MockLifeOptions = Partial<MockLifeState>;

export const MOCK_LIFE_LIMITS = { areas: 50, subAreas: 20, metrics: 100 } as const;

export function createMockLifeState(options: MockLifeOptions = {}): MockLifeState {
  const reminder: MockCheckInReminder = { enabled: false, push: false, deliveryHour: 19 };
  const life = structuredClone({
    areas: [], subAreas: [], metrics: [], values: [], scales: [], logs: [], logFields: [], logItems: [], entryLinks: [], checkInReminder: reminder, reflections: [], goals: [], dashboards: [], events: [], outlooks: [], ...options,
  });
  const none = { startsOn: null, endsOn: null, eraId: null };
  return {
    ...life,
    areas: life.areas.map((area) => ({ ...none, diaryId: null, tags: [], scoreWeight: 1, sensitive: false, ...area })),
    metrics: life.metrics.map((metric) => ({
      ...none, scaleId: null, replacesMetricId: null, checkIn: true, counterTags: [], counterPersonIds: [], counterGroups: [], formula: null, rollup: null, logId: null, logFieldId: null, logFilterFieldId: null, logFilterValue: null,
      target: null, habit: false, plannedDays: [], scoreWeight: 1, ...metric,
    })),
    values: life.values.map((value) => ({ ...value, counted: false })),
  };
}

const clean = (value: string | null | undefined) => (value?.trim() ? value.trim() : null);
/** An area's tags as the API keeps them: trimmed, each once. */
const mockAreaTags = (tags: readonly string[] | undefined) => [...new Set((tags ?? []).map((tag) => tag.trim()).filter(Boolean))];
const nextId = (items: readonly { id: number }[]) => Math.max(0, ...items.map((item) => item.id)) + 1;
const byPosition = <T extends { position: number; id: number }>(items: readonly T[]) => [...items].sort((a, b) => a.position - b.position || a.id - b.id);
const sameName = (left: string, right: string) => left.toLowerCase() === right.toLowerCase();

function areaOf(life: MockLifeState, area: MockLifeArea): LifeArea {
  return { startsOn: null, endsOn: null, eraId: null, diaryId: null, tags: [], scoreWeight: 1, sensitive: false, ...area, metricCount: life.metrics.filter((metric) => metric.areaId === area.id && !metric.archived).length };
}

function metricOf(life: MockLifeState, metric: MockLifeMetric): LifeMetric {
  return {
    startsOn: null, endsOn: null, eraId: null, scaleId: null, replacesMetricId: null, checkIn: true, counterTags: [], counterPersonIds: [], counterGroups: [], formula: null,
    rollup: null, logId: null, logFieldId: null, logFilterFieldId: null, logFilterValue: null, target: null, habit: false, plannedDays: [], scoreWeight: 1,
    ...metric,
    step: metric.step ?? null,
    valueCount: life.values.filter((value) => value.metricId === metric.id).length,
    replacedByMetricId: life.metrics.find((other) => other.replacesMetricId === metric.id)?.id ?? null,
  };
}

/** Names are unique among an area's tracked metrics: an archived one may share its successor's. */
const nameTaken = (life: MockLifeState, areaId: number, name: string, exceptId: number | null) =>
  life.metrics.some((metric) => metric.areaId === areaId && metric.id !== exceptId && !metric.archived && sameName(metric.name, name));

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
    const dates = mockDates(state, null, draft);
    if (refused(dates)) return fulfillApiError(route, dates.status, dates.code, 'These dates are not valid');
    const now = new Date().toISOString();
    const area: MockLifeArea = {
      id: nextId(life.areas), name: draft.name.trim(), icon: clean(draft.icon), color: clean(draft.color)?.toUpperCase() ?? null,
      description: clean(draft.description), position: Math.max(-1, ...life.areas.map((item) => item.position)) + 1, ...dates,
      diaryId: draft.diaryId ?? null, tags: mockAreaTags(draft.tags), scoreWeight: draft.scoreWeight ?? 1, sensitive: draft.sensitive ?? false, archived: false, createdAt: now, updatedAt: now,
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
    if (changes.diaryId && !state.diaries.some((diary) => diary.id === changes.diaryId)) return fulfillApiError(route, 404, 'DIARY_NOT_FOUND', 'Diary not found');
    const dates = mockDates(state, area, changes);
    if (refused(dates)) return fulfillApiError(route, dates.status, dates.code, 'These dates are not valid');
    Object.assign(area, {
      name,
      ...dates,
      ...(changes.icon === undefined ? {} : { icon: clean(changes.icon) }),
      ...(changes.color === undefined ? {} : { color: clean(changes.color)?.toUpperCase() ?? null }),
      ...(changes.description === undefined ? {} : { description: clean(changes.description) }),
      ...(changes.archived === undefined ? {} : { archived: changes.archived }),
      ...(changes.diaryId === undefined ? {} : { diaryId: changes.diaryId }),
      ...(changes.tags === undefined ? {} : { tags: mockAreaTags(changes.tags) }),
      ...(changes.scoreWeight === undefined ? {} : { scoreWeight: changes.scoreWeight }),
      ...(changes.sensitive === undefined ? {} : { sensitive: changes.sensitive }),
      updatedAt: new Date().toISOString(),
    });
    await fulfillJson(route, areaOf(state.life, area));
  }],
  ['DELETE', /^\/api\/life\/areas\/(\d+)$/, async ({ route, state }, area) => {
    const life = state.life;
    const kept = mockAreaReadElsewhere(life, area.id);
    if (kept) return fulfillApiError(route, 409, kept, 'Another area reads this one');
    const metricIds = new Set(life.metrics.filter((metric) => metric.areaId === area.id).map((metric) => metric.id));
    life.areas = life.areas.filter((item) => item.id !== area.id);
    life.subAreas = life.subAreas.filter((item) => item.areaId !== area.id);
    life.metrics = life.metrics.filter((item) => !metricIds.has(item.id));
    life.values = life.values.filter((item) => !metricIds.has(item.metricId));
    life.entryLinks = life.entryLinks.filter((item) => item.metricId === null || !metricIds.has(item.metricId));
    removeMockLogs(life, life.logs.filter((log) => log.areaId === area.id).map((log) => log.id));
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
    const scaled = mockScaledDefinition(life, draft);
    if (refused(scaled)) return fulfillApiError(route, scaled.status, scaled.code, 'This scale or range is not valid for the metric');
    const dates = mockDates(state, null, draft);
    if (refused(dates)) return fulfillApiError(route, dates.status, dates.code, 'These dates are not valid');
    if (nameTaken(life, area.id, draft.name.trim(), null)) return fulfillApiError(route, 409, 'LIFE_METRIC_NAME_TAKEN', 'A metric with this name already exists in this area');
    const sources = mockCounterSources(state, scaled.definition.type, draft, null);
    if (refused(sources)) return fulfillApiError(route, sources.status, sources.code, 'A counter counts the entries of at least one tag, person or group');
    const formula = mockFormula(life, { areaId: area.id, metricId: null, type: scaled.definition.type, frequency: draft.frequency }, draft.formula, null);
    if (refused(formula)) return fulfillApiError(route, formula.status, formula.code, 'This formula cannot be calculated');
    const feed = mockLogFeed(life, scaled.definition.type, draft, null);
    if (refused(feed)) return fulfillApiError(route, feed.status, feed.code, 'A log metric reads one of your logs');
    const rollup = mockRollup(scaled.definition.type, draft.frequency, draft.rollup, null);
    if (refused(rollup)) return fulfillApiError(route, rollup.status, rollup.code, 'Only a daily or weekly metric holding numbers rolls up');
    const plan = mockPlan({ ...scaled.definition, frequency: draft.frequency, direction: draft.direction ?? 'higher' }, draft, null);
    if (refused(plan)) return fulfillApiError(route, plan.status, plan.code, 'This target, habit or plan does not suit the metric');
    const metric: MockLifeMetric = {
      id: nextId(life.metrics), areaId: area.id, subAreaId: draft.subAreaId ?? null, name: draft.name.trim(), helpText: clean(draft.helpText),
      frequency: draft.frequency, direction: draft.direction ?? 'higher', ...scaled.definition, scaleId: scaled.scaleId, ...dates,
      replacesMetricId: null, position: Math.max(-1, ...siblings.map((item) => item.position)) + 1, ...sources, formula: formula.formula, ...feed, ...rollup, ...plan,
      checkIn: !['counter', 'formula', 'log', 'mood'].includes(scaled.definition.type) && (draft.checkIn ?? true), scoreWeight: draft.scoreWeight ?? 1, archived: false,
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
    // The area's metrics, then the other areas' its formulas read (slice 10)
    const metrics = [...byPosition(state.life.metrics.filter((metric) => metric.areaId === area.id)), ...mockReadElsewhere(state.life, area.id)];
    const values = metrics.flatMap((metric) => mockValuesWithFeeds(state.life, metric, mockValuesWithCounts(state, metric, state.life.values
      .filter((value) => value.metricId === metric.id)
      .map((value) => ({ ...value, counted: false })))));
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
  const scaled = mockScaledDefinition(life, changes, metric);
  if (refused(scaled)) return fulfillApiError(route, scaled.status, scaled.code, 'This scale or range is not valid for the metric');
  const { definition } = scaled;
  const dates = mockDates(state, metric, changes);
  if (refused(dates)) return fulfillApiError(route, dates.status, dates.code, 'These dates are not valid');
  const typeChanges = definition.type !== metric.type || (definition.type === 'duration' && definition.unit !== metric.unit);
  if (values.length > 0 && (typeChanges || (changes.frequency !== undefined && changes.frequency !== metric.frequency))) {
    return fulfillApiError(route, 409, 'LIFE_METRIC_HAS_VALUES', 'A metric with values cannot change its type, frequency or unit of time');
  }
  if (values.some((value) => value.value !== null && !fits(definition, value.value))) {
    return fulfillApiError(route, 409, 'LIFE_METRIC_VALUES_OUT_OF_RANGE', 'Some of the metric’s values fall outside this range or these options');
  }
  const sources = mockCounterSources(state, definition.type, changes, metric.type === 'counter' ? metric : null);
  if (refused(sources)) return fulfillApiError(route, sources.status, sources.code, 'A counter counts the entries of at least one tag, person or group');
  const frequency = changes.frequency ?? metric.frequency;
  const feed = mockLogFeed(life, definition.type, changes, metric.type === 'log'
    ? { logId: metric.logId ?? null, logFieldId: metric.logFieldId ?? null, logFilterFieldId: metric.logFilterFieldId ?? null, logFilterValue: metric.logFilterValue ?? null }
    : null);
  if (refused(feed)) return fulfillApiError(route, feed.status, feed.code, 'A log metric reads one of your logs');
  const rollup = mockRollup(definition.type, frequency, changes.rollup, metric.rollup ?? null);
  if (refused(rollup)) return fulfillApiError(route, rollup.status, rollup.code, 'Only a daily or weekly metric holding numbers rolls up');
  const plan = mockPlan({ ...definition, frequency, direction: changes.direction ?? metric.direction }, changes, metric);
  if (refused(plan)) return fulfillApiError(route, plan.status, plan.code, 'This target, habit or plan does not suit the metric');
  const rollupGone = Boolean(metric.rollup) && rollup.rollup === null;
  if ((definition.type !== metric.type || frequency !== metric.frequency || rollupGone) && mockReadByFormula(life, metric)) {
    return fulfillApiError(route, 409, 'LIFE_METRIC_USED_IN_FORMULA', 'A formula reads this metric: change the formula first');
  }
  const formula = mockFormula(life, { areaId: metric.areaId, metricId: metric.id, type: definition.type, frequency }, changes.formula, metric.type === 'formula' ? metric.formula ?? null : null);
  if (refused(formula)) return fulfillApiError(route, formula.status, formula.code, 'This formula cannot be calculated');
  const name = changes.name?.trim() ?? metric.name;
  const archived = changes.archived ?? metric.archived;
  if (!archived && nameTaken(life, metric.areaId, name, metric.id)) {
    return fulfillApiError(route, 409, 'LIFE_METRIC_NAME_TAKEN', 'A metric with this name already exists in this area');
  }
  Object.assign(metric, {
    ...definition,
    scaleId: scaled.scaleId,
    ...dates,
    name,
    ...(changes.frequency === undefined ? {} : { frequency: changes.frequency }),
    ...(changes.subAreaId === undefined ? {} : { subAreaId: changes.subAreaId }),
    ...(changes.helpText === undefined ? {} : { helpText: clean(changes.helpText) }),
    ...(changes.direction === undefined ? {} : { direction: changes.direction }),
    ...(changes.checkIn === undefined ? {} : { checkIn: changes.checkIn }),
    ...(changes.archived === undefined ? {} : { archived: changes.archived }),
    ...(changes.scoreWeight === undefined ? {} : { scoreWeight: changes.scoreWeight }),
    ...sources,
    formula: formula.formula,
    ...feed,
    ...rollup,
    ...plan,
  });
  if (metric.type === 'counter' || metric.type === 'formula' || metric.type === 'log' || metric.type === 'mood') metric.checkIn = false;
  await fulfillJson(route, metricOf(life, metric));
}

type ValueRefusal = { status: number; code: string; message: string };
type MockValue = MockLifeValue & { counted: boolean };

/**
 * What the API makes of a period's value (`PUT …/values/:period`, and each cell of `PUT /api/life/values`): the value
 * recorded, or why it is refused. A week named by another week start's first day is the writer's week holding its
 * fourth day (ADR 0030).
 */
export function mockCheckValue(state: MockAppState, metric: MockLifeMetric, named: string, body: Schemas['SetLifeValueDto']): { saved: MockValue } | ValueRefusal {
  if (metric.archived) return { status: 409, code: 'LIFE_METRIC_ARCHIVED', message: 'An archived metric keeps its values as they are' };
  if (metric.type === 'formula') return { status: 409, code: 'LIFE_FORMULA_CALCULATED', message: 'A formula is calculated from other metrics: its values are not typed' };
  if (!periodFits(metric.frequency, named)) return { status: 400, code: 'LIFE_PERIOD_INVALID', message: 'This period does not match the metric’s frequency' };
  const period = writersWeekOf(state, metric.frequency, named);
  const notApplicable = body.notApplicable === true;
  const value = body.value ?? null;
  const text = body.text?.trim() || null;
  // A marker typed after `|` beside the value (slice 14b), trimmed: never on its own, at most 100 characters
  const marker = typeof body.marker === 'string' ? body.marker.trim() : null;
  if ([value, text, notApplicable || null].filter((given) => given !== null).length !== 1 || (marker?.length ?? 0) > 100) {
    return { status: 400, code: 'VALIDATION_FAILED', message: 'A period has one value, a text or not applicable, and a marker only beside one' };
  }
  const wrongKind = metric.type === 'text' ? value !== null : text !== null;
  if (mockIsCounted(state, metric, period)) return { status: 409, code: 'LIFE_COUNTER_COUNTED', message: 'This period has entries: the counter counts them itself' };
  if (mockIsFed(state.life, metric, period)) return { status: 409, code: 'LIFE_LOG_FED', message: 'This period has items in the log: the metric adds them up itself' };
  if (wrongKind || (value !== null && !fits(metric, value))) return { status: 400, code: 'LIFE_VALUE_OUT_OF_RANGE', message: 'This value is not one the metric takes' };
  return { saved: { metricId: metric.id, period, value, text, notApplicable, ...(marker !== null && { marker }), counted: false } };
}

async function setValue({ route, request, state }: RouteContext, metric: MockLifeMetric, named: string): Promise<void> {
  const checked = mockCheckValue(state, metric, named, request.postDataJSON() as Schemas['SetLifeValueDto']);
  if (!('saved' in checked)) return fulfillApiError(route, checked.status, checked.code, checked.message);
  const { saved } = checked;
  state.life.values = [...state.life.values.filter((item) => item.metricId !== metric.id || item.period !== saved.period), saved];
  await fulfillJson(route, saved);
}

/** `/api/life` as the API answers it (ADR 0029): each writer's areas, sub-areas, metrics and values, by their own rules. */
export async function handleLifeRoutes(context: RouteContext): Promise<boolean> {
  const { route, request, pathname, state } = context;
  if (!pathname.startsWith('/api/life/')) return false;
  if (await handleLifeTemplateRoutes(context)) return true;
  if (await handleLifeScaleRoutes(context)) return true;
  if (await handleLifeLogRoutes(context)) return true;
  if (await handleLifeLinkRoutes(context)) return true;
  if (await handleLifeInputRoutes(context, (metric) => metricOf(state.life, metric))) return true;
  if (await handleLifeValueBatchRoutes(context)) return true;
  if (await handleLifeGoalRoutes(context)) return true;
  if (await handleLifeDashboardRoutes(context)) return true;
  if (await handleLifeEventRoutes(context)) return true;
  if (await handleLifeOutlookRoutes(context)) return true;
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

  const successorMatch = /^\/api\/life\/metrics\/(\d+)\/successor$/.exec(pathname);
  if (successorMatch && method === 'POST') {
    const old = state.life.metrics.find((item) => item.id === Number(successorMatch[1]));
    if (old) await succeedMockMetric(context, old, (item) => metricOf(state.life, item));
    else await fulfillApiError(route, 404, 'LIFE_METRIC_NOT_FOUND', 'Metric not found');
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
    if (mockReadByFormula(state.life, metric)) {
      await fulfillApiError(route, 409, 'LIFE_METRIC_USED_IN_FORMULA', 'A formula reads this metric: change the formula first');
      return true;
    }
    state.life.metrics = state.life.metrics.filter((item) => item.id !== metric.id);
    state.life.values = state.life.values.filter((item) => item.metricId !== metric.id);
    state.life.entryLinks = state.life.entryLinks.filter((item) => item.metricId !== metric.id);
    await fulfillJson(route, { success: true });
  } else if (period !== null && method === 'PUT') await setValue(context, metric, period);
  else if (period !== null && method === 'DELETE' && metric.type === 'formula') {
    await fulfillApiError(route, 409, 'LIFE_FORMULA_CALCULATED', 'A formula is calculated from other metrics: its values are not typed');
  } else if (period !== null && method === 'DELETE') {
    const cleared = writersWeekOf(state, metric.frequency, period);
    state.life.values = state.life.values.filter((item) => item.metricId !== metric.id || item.period !== cleared);
    await fulfillJson(route, { success: true });
  } else return false;
  return true;
}
