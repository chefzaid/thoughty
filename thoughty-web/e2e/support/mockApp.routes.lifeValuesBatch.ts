import type { components } from '../../src/generated/openapi';
import { fulfillJson, type RouteContext } from './mockApp.route-utils';
import { mockCheckValue, type MockLifeValue } from './mockApp.routes.life';
import { periodFits } from './mockApp.life-definitions';
import { writersWeekOf } from './mockApp.routes.writers-calendar';

type Schemas = components['schemas'];
type State = Schemas['LifeValueStateDto'];

const stateOf = (value: MockLifeValue | undefined): State | null => (value
  ? { value: value.value, text: value.text, notApplicable: value.notApplicable, ...(value.marker !== undefined && { marker: value.marker }) }
  : null);

/**
 * `PUT /api/life/values` as the API answers it (slice 11): each cell checked as one period's value is, a refused one
 * listed with its code and the others recorded, each with what it held before; a cell with none of a value, a text and
 * not applicable leaves its period without data; a period named twice is refused the second time.
 */
export async function handleLifeValueBatchRoutes({ route, request, pathname, state }: RouteContext): Promise<boolean> {
  if (pathname !== '/api/life/values' || request.method() !== 'PUT') return false;
  const { cells } = request.postDataJSON() as Schemas['SetLifeValuesDto'];
  const saved: Schemas['LifeValueChangeDto'][] = [];
  const refused: Schemas['LifeValueRefusalDto'][] = [];
  const seen = new Set<string>();
  for (const cell of cells) {
    const refuse = (code: Schemas['LifeValueRefusalDto']['code']) => refused.push({ metricId: cell.metricId, period: cell.period, code });
    const metric = state.life.metrics.find((item) => item.id === cell.metricId);
    if (!metric) {
      refuse('LIFE_METRIC_NOT_FOUND');
      continue;
    }
    const period = periodFits(metric.frequency, cell.period) ? writersWeekOf(state, metric.frequency, cell.period) : cell.period;
    const empty = (cell.value ?? null) === null && !cell.text && cell.notApplicable !== true;
    const checked = mockCheckValue(state, metric, cell.period, empty ? { value: 0 } : cell);
    const code = 'saved' in checked ? null : checked.code;
    // An empty cell only needs the period to be one the metric can hold a value for
    // A marker goes only beside a value
    const lone = empty && typeof cell.marker === 'string';
    if ((code && !(empty && code === 'LIFE_VALUE_OUT_OF_RANGE')) || lone || seen.has(`${metric.id}:${period}`)) {
      refuse((code ?? 'VALIDATION_FAILED') as Schemas['LifeValueRefusalDto']['code']);
      continue;
    }
    seen.add(`${metric.id}:${period}`);
    const before = state.life.values.find((item) => item.metricId === metric.id && item.period === period);
    const others = state.life.values.filter((item) => item !== before);
    const after = empty || !('saved' in checked) ? null : checked.saved;
    state.life.values = after ? [...others, after] : others;
    saved.push({ metricId: metric.id, period, before: stateOf(before), after: stateOf(after ?? undefined) });
  }
  await fulfillJson(route, { saved, refused });
  return true;
}
