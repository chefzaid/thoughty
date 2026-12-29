import type { components } from '../../src/generated/openapi';
import { periodOfDay } from '../../src/components/Life/lifeSequence';
import { fulfillJson, type RouteContext } from './mockApp.route-utils';
import { mockLogOf } from './mockApp.routes.lifeLogs';
import type { MockLifeMetric, MockLifeState } from './mockApp.routes.life';
import type { MockAppState } from './mockApp.shared';

type Schemas = components['schemas'];
type LifeMetric = Schemas['LifeMetricResponseDto'];
type Value = Schemas['LifeValueResponseDto'];
type Refusal = { status: number; code: 'LIFE_METRIC_SCALE_INVALID' | 'LIFE_LOG_FEED_INVALID' | 'LIFE_LOG_NOT_FOUND' };
type MetricChanges = Partial<Pick<Schemas['CreateLifeMetricDto'], 'rollup' | 'logId' | 'logFieldId' | 'logFilterFieldId' | 'logFilterValue'>>;

const SUMMED = ['number', 'money', 'duration'];
const FILTERED = ['choice', 'boolean'];

/**
 * The roll-up a metric gets, as the API settles it (slice 10): only a daily or weekly metric holding numbers rolls up
 * (`400 LIFE_METRIC_SCALE_INVALID` for another given one); one that stops being one lets it go.
 */
export function mockRollup(type: LifeMetric['type'], frequency: LifeMetric['frequency'], given: LifeMetric['rollup'] | undefined, current: LifeMetric['rollup']): { rollup: LifeMetric['rollup'] } | Refusal {
  const rollsUp = (frequency === 'day' || frequency === 'week') && type !== 'choice' && type !== 'text';
  if (!rollsUp) return given ? { status: 400, code: 'LIFE_METRIC_SCALE_INVALID' } : { rollup: null };
  return { rollup: given === undefined ? current : given };
}

/**
 * The log a metric reads, as the API settles it: a log metric reads one of the writer's logs in any area, and sums a
 * number or money field of it or counts its items; another type reads none.
 */
export function mockLogFeed(
  life: MockLifeState,
  type: LifeMetric['type'],
  changes: MetricChanges,
  current: Pick<LifeMetric, 'logId' | 'logFieldId' | 'logFilterFieldId' | 'logFilterValue'> | null,
): { logId: number | null; logFieldId: number | null; logFilterFieldId: number | null; logFilterValue: number | null } | Refusal {
  if (type !== 'log') {
    return (changes.logId ?? changes.logFieldId ?? changes.logFilterFieldId ?? changes.logFilterValue ?? null) === null
      ? { logId: null, logFieldId: null, logFilterFieldId: null, logFilterValue: null }
      : { status: 400, code: 'LIFE_LOG_FEED_INVALID' };
  }
  const logId = changes.logId !== undefined ? changes.logId : current?.logId ?? null;
  if (logId === null) return { status: 400, code: 'LIFE_LOG_FEED_INVALID' };
  if (!life.logs.some((log) => log.id === logId)) return { status: 404, code: 'LIFE_LOG_NOT_FOUND' };
  const sameLog = current?.logId === logId;
  const logFieldId = changes.logFieldId !== undefined ? changes.logFieldId : (sameLog ? current.logFieldId : null);
  const logFilterFieldId = changes.logFilterFieldId !== undefined ? changes.logFilterFieldId : (sameLog ? current.logFilterFieldId : null);
  const sameFilterField = sameLog && logFilterFieldId !== null && logFilterFieldId === current.logFilterFieldId;
  const logFilterValue = changes.logFilterValue !== undefined ? changes.logFilterValue : (sameFilterField ? current.logFilterValue : null);
  if ((logFilterFieldId === null) !== (logFilterValue === null)) return { status: 400, code: 'LIFE_LOG_FEED_INVALID' };
  const field = life.logFields.find((each) => each.id === logFieldId && each.logId === logId);
  if (logFieldId !== null && (!field || !SUMMED.includes(field.type))) return { status: 400, code: 'LIFE_LOG_FEED_INVALID' };
  if (logFilterFieldId !== null && logFilterValue !== null) {
    const filterField = life.logFields.find((each) => each.id === logFilterFieldId && each.logId === logId);
    if (!filterField || !FILTERED.includes(filterField.type)) return { status: 400, code: 'LIFE_LOG_FEED_INVALID' };
  }
  return { logId, logFieldId, logFilterFieldId, logFilterValue };
}

/** A log metric's fed periods: its log's items done or under way by the day each began, counted or summed by its field. */
function mockFedValues(life: MockLifeState, metric: MockLifeMetric): Value[] {
  if (metric.type !== 'log') return [];
  const totals = new Map<string, number>();
  for (const item of life.logItems) {
    if (item.logId !== metric.logId || !item.occurredOn || !['done', 'in_progress'].includes(item.status)) continue;
    if (metric.logFilterFieldId !== null && metric.logFilterFieldId !== undefined) {
      const matched = item.values.find((value) => value.fieldId === metric.logFilterFieldId)?.value ?? null;
      if (matched !== metric.logFilterValue) continue;
    }
    const amount = metric.logFieldId ? item.values.find((value) => value.fieldId === metric.logFieldId)?.value ?? null : 1;
    if (amount === null) continue;
    const period = periodOfDay(metric.frequency, item.occurredOn);
    totals.set(period, Number(((totals.get(period) ?? 0) + amount).toFixed(6)));
  }
  return [...totals].map(([period, value]) => ({ metricId: metric.id, period, value, text: null, notApplicable: false, counted: true }));
}

/** Whether the log feeds a log metric's period, which then takes no value typed (`409 LIFE_LOG_FED`). */
export const mockIsFed = (life: MockLifeState, metric: MockLifeMetric, period: string): boolean => mockFedValues(life, metric).some((value) => value.period === period);

/** A metric's values with its log's fed periods in place of those typed before. */
export function mockValuesWithFeeds(life: MockLifeState, metric: MockLifeMetric, typed: readonly Value[]): Value[] {
  const fed = mockFedValues(life, metric);
  const periods = new Set(fed.map((value) => value.period));
  return [...typed.filter((value) => !periods.has(value.period)), ...fed].sort((left, right) => left.period.localeCompare(right.period));
}

const reads = (formula: MockLifeMetric, id: number) => formula.type === 'formula' && new RegExp(`\\{${id}\\}`).test(formula.formula ?? '');

/** The other areas' metrics an area's formulas read, directly or through other formulas, in the areas' order. */
export function mockReadElsewhere(life: MockLifeState, areaId: number): MockLifeMetric[] {
  const found = new Set<number>();
  const pending = life.metrics.filter((metric) => metric.areaId === areaId && metric.type === 'formula');
  while (pending.length > 0) {
    const formula = pending.pop()!;
    for (const metric of life.metrics.filter((each) => reads(formula, each.id) && !found.has(each.id))) {
      found.add(metric.id);
      pending.push(metric);
    }
  }
  const areaOrder = (metric: MockLifeMetric) => life.areas.find((area) => area.id === metric.areaId)?.position ?? 0;
  return life.metrics.filter((metric) => found.has(metric.id) && metric.areaId !== areaId)
    .sort((left, right) => areaOrder(left) - areaOrder(right) || left.position - right.position || left.id - right.id);
}

/** The metrics a log or a field feeds, which keep it (`409 LIFE_LOG_FEEDS_METRIC`). */
export const mockFedMetrics = (life: MockLifeState, logIds: readonly number[], fieldIds: readonly number[] = []): MockLifeMetric[] =>
  life.metrics.filter((metric) => (metric.logId !== null && metric.logId !== undefined && logIds.includes(metric.logId))
    || (metric.logFieldId !== null && metric.logFieldId !== undefined && fieldIds.includes(metric.logFieldId))
    || (metric.logFilterFieldId !== null && metric.logFilterFieldId !== undefined && fieldIds.includes(metric.logFilterFieldId)));

/** What keeps an area from going: another area's formula reading its metrics, or another area's metric fed by its logs. */
export function mockAreaReadElsewhere(life: MockLifeState, areaId: number): 'LIFE_METRIC_USED_IN_FORMULA' | 'LIFE_LOG_FEEDS_METRIC' | null {
  const own = life.metrics.filter((metric) => metric.areaId === areaId).map((metric) => metric.id);
  if (life.metrics.some((formula) => formula.areaId !== areaId && own.some((id) => reads(formula, id)))) return 'LIFE_METRIC_USED_IN_FORMULA';
  const logs = life.logs.filter((log) => log.areaId === areaId).map((log) => log.id);
  return mockFedMetrics(life, logs).some((metric) => metric.areaId !== areaId) ? 'LIFE_LOG_FEEDS_METRIC' : null;
}

/** `GET /api/life/inputs` as the API answers it: every metric and log of the writer's, by area. */
export async function handleLifeInputRoutes({ route, request, pathname, state }: RouteContext, metricOf: (metric: MockLifeMetric) => LifeMetric): Promise<boolean> {
  if (pathname !== '/api/life/inputs' || request.method() !== 'GET') return false;
  const life = (state as MockAppState).life;
  const areaOrder = (areaId: number) => life.areas.find((area) => area.id === areaId)?.position ?? 0;
  const ordered = <T extends { areaId: number; position: number; id: number }>(items: readonly T[]) =>
    [...items].sort((left, right) => areaOrder(left.areaId) - areaOrder(right.areaId) || left.position - right.position || left.id - right.id);
  await fulfillJson(route, { metrics: ordered(life.metrics).map(metricOf), logs: ordered(life.logs).map((log) => mockLogOf(life, log)) });
  return true;
}
