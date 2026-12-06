import type { components } from '../../src/generated/openapi';
import { FormulaError } from '../../src/components/Life/lifeFormula';
import { readFormula } from '../../src/components/Life/lifeFormulaCheck';
import type { MockLifeMetric, MockLifeState } from './mockApp.routes.life';

type LifeMetric = components['schemas']['LifeMetricResponseDto'];
type Refusal = { status: number; code: 'LIFE_METRIC_SCALE_INVALID' | 'LIFE_FORMULA_INVALID' | 'LIFE_FORMULA_LOOP' };

/** A mock metric read as the formula parser reads the API's: its id, name, type, frequency, formula and whether archived. */
const asMetric = (metric: MockLifeMetric) => ({ formula: null, ...metric }) as unknown as LifeMetric;

/**
 * The formula a metric gets, as the API settles it (ADR 0031): only a formula has one and it needs one, reading the
 * writer's other metrics that hold numbers in any area, one tracked more often only inside an aggregate or through its
 * roll-up, and never itself through other formulas. The web's own parser reads it, as the API's reads the same grammar.
 */
export function mockFormula(
  life: MockLifeState,
  target: { areaId: number; metricId: number | null; type: LifeMetric['type']; frequency: LifeMetric['frequency'] },
  given: string | null | undefined,
  current: string | null,
): { formula: string | null } | Refusal {
  if (target.type !== 'formula') return given ? { status: 400, code: 'LIFE_METRIC_SCALE_INVALID' } : { formula: null };
  const text = (given === undefined ? current : given)?.trim() ?? '';
  // The writer's metrics in every area (slice 10): references are by id, so names do not matter here
  const metrics = life.metrics.map(asMetric);
  try {
    const read = readFormula(text, metrics, target.metricId, target.frequency);
    if ('formula' in read) return { formula: text };
    return { status: 400, code: read.problem.key === 'lifeFormulaLoop' ? 'LIFE_FORMULA_LOOP' : 'LIFE_FORMULA_INVALID' };
  } catch (error) {
    if (error instanceof FormulaError) return { status: 400, code: 'LIFE_FORMULA_INVALID' };
    throw error;
  }
}

/** Whether some formula of any area reads the metric, which then keeps its type, frequency and roll-up and cannot be deleted. */
export function mockReadByFormula(life: MockLifeState, metric: MockLifeMetric): boolean {
  return life.metrics.some((other) => other.id !== metric.id && other.type === 'formula'
    && new RegExp(`\\{${metric.id}\\}`).test(other.formula ?? ''));
}

/** A template's formula, written with names, as the API keeps it: each name the area's metric of that name by id. */
export function mockStoredFormula(life: MockLifeState, areaId: number, formula: string): string {
  return formula.replaceAll(/\[((?:[^\]]|\]\])*)\]/g, (_match, name: string) => {
    const plain = name.replaceAll(']]', ']').toLowerCase();
    return `{${life.metrics.find((metric) => metric.areaId === areaId && metric.name.toLowerCase() === plain)?.id ?? 0}}`;
  });
}
