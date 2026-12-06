import type { LifeArea, LifeMetric, LifeValue } from '../../services/api';
import { periodBounds, periodInRange, rangeOf } from './lifeDates';
import { FORMULA_FUNCTIONS, parseFormula, type FormulaNode } from './lifeFormula';
import { FREQUENCY_RANK, formulaReads } from './lifeFormulaCheck';
import { anchorOf, rolledUp } from './lifeRollups';
import { periodOfDay, periodsFrom, shiftPeriod } from './lifeSequence';
import { periodShare, statePeriods, type LifeStateSpan } from './lifeStateSpans';
import { lifeCellKey, MAX_DECIMALS } from './lifeValues';

/**
 * Formula metrics worked out in the browser (ADR 0031), from the values the area's page already holds, as the scores
 * are: nothing is stored, and a formula follows each value as it is typed. A formula has a value in each of its periods
 * that some metric it reads has a value in, when the formula gives a number there:
 * - a metric tracked as often is read in the same period; one tracked less often (a yearly one in a monthly formula), in
 *   the period holding it; one tracked more often inside sum, average, min, max, count or last, as all its values in the
 *   period (a week counts in the month and year of its fourth day), or bare as its roll-up over the period;
 * - a metric may be another area's (ADR 0031 › Across areas): the page reads its values with the area's;
 * - no data and not applicable are no value: a sum or a product with one has none, an aggregate leaves it out, a
 *   division by zero has none;
 * - `change` and `previous` read the period before, `running` adds up every period so far;
 * - `share("…")` is the share of the period spent in that state, from the writer's state spans (life eras naming a
 *   state; ADR 0029 › Life timeline, events and state spans), up to the writer's day; the periods a span touches count
 *   among the formula's periods.
 */

type Frequency = LifeMetric['frequency'];
/** Each metric's numbers by period. */
type Series = ReadonlyMap<number, ReadonlyMap<string, number>>;
/** What `share` reads: the writer's state spans, and their day. */
export interface FormulaStates {
  readonly spans: readonly LifeStateSpan[];
  readonly today: string;
}
const NO_STATES: FormulaStates = { spans: [], today: '' };

const finite = (value: number | null): number | null => (value === null || !Number.isFinite(value) ? null : Number(value.toFixed(MAX_DECIMALS)));

/** A formula's values, by period, for a metric tracked `frequency`, from the series of what it reads, up to `current`. */
export function evaluateFormula(node: FormulaNode, frequency: Frequency, series: Series, current: string, states: FormulaStates = NO_STATES): Map<string, number> {
  const finerValues = new Map<number, Map<string, number[]>>();
  const runningSums = new Map<FormulaNode, { periods: string[]; sums: number[] }>();
  const isFiner = (metric: LifeMetric) => FREQUENCY_RANK[metric.frequency] < FREQUENCY_RANK[frequency];

  /** The values of a metric tracked more often, grouped by the formula's period holding each, in order. */
  const finer = (metric: LifeMetric): Map<string, number[]> => {
    let grouped = finerValues.get(metric.id);
    if (!grouped) {
      grouped = new Map();
      for (const [period, value] of [...(series.get(metric.id) ?? [])].sort(([left], [right]) => left.localeCompare(right))) {
        const holding = periodOfDay(frequency, anchorOf(metric.frequency, period));
        grouped.set(holding, [...(grouped.get(holding) ?? []), value]);
      }
      finerValues.set(metric.id, grouped);
    }
    return grouped;
  };

  const domain = new Set<string>();
  const visitRefs = (part: FormulaNode): void => {
    if (part.kind === 'ref') {
      for (const period of series.get(part.metric.id)?.keys() ?? []) {
        if (FREQUENCY_RANK[part.metric.frequency] <= FREQUENCY_RANK[frequency]) {
          domain.add(periodOfDay(frequency, anchorOf(part.metric.frequency, period)));
        } else {
          const { first, last } = periodBounds(part.metric.frequency, period);
          const end = periodOfDay(frequency, last);
          periodsFrom(frequency, periodOfDay(frequency, first), end < current ? end : current).forEach((each) => domain.add(each));
        }
      }
    } else if (part.kind === 'state') statePeriods(states.spans, part.state, frequency, current).forEach((period) => domain.add(period));
    else if (part.kind === 'negate') visitRefs(part.operand);
    else if (part.kind === 'binary') [part.left, part.right].forEach(visitRefs);
    else if (part.kind === 'call') part.args.forEach(visitRefs);
  };
  visitRefs(node);
  const ordered = [...domain].sort((left, right) => left.localeCompare(right));

  const running = (part: FormulaNode, period: string): number | null => {
    let totals = runningSums.get(part);
    if (!totals) {
      totals = { periods: [], sums: [] };
      let sum = 0;
      for (const each of ordered) {
        const value = evaluate(part, each);
        if (value === null) continue;
        sum += value;
        totals.periods.push(each);
        totals.sums.push(sum);
      }
      runningSums.set(part, totals);
    }
    let index = totals.periods.length - 1;
    while (index >= 0 && totals.periods[index]! > period) index -= 1;
    return index < 0 ? null : totals.sums[index]!;
  };

  const samples = (args: readonly FormulaNode[], period: string): number[] => args.flatMap((arg) => {
    if (arg.kind === 'ref' && isFiner(arg.metric)) return finer(arg.metric).get(period) ?? [];
    const value = evaluate(arg, period);
    return value === null ? [] : [value];
  });

  const call = (part: Extract<FormulaNode, { kind: 'call' }>, period: string): number | null => {
    const [first, second] = part.args as [FormulaNode, FormulaNode | undefined];
    if (part.name === 'share') return first.kind === 'state' ? periodShare(states.spans, first.state, frequency, period, states.today) : null;
    if (FORMULA_FUNCTIONS[part.name].aggregate) {
      const found = samples(part.args, period);
      if (part.name === 'count') return found.length;
      if (found.length === 0) return null;
      switch (part.name) {
        case 'sum':
          return found.reduce((total, value) => total + value, 0);
        case 'average':
          return found.reduce((total, value) => total + value, 0) / found.length;
        case 'min':
          return Math.min(...found);
        case 'max':
          return Math.max(...found);
        default:
          return found.at(-1)!;
      }
    }
    const value = evaluate(first, period);
    switch (part.name) {
      case 'ratio':
        return divide(value, evaluate(second!, period));
      case 'change':
        return subtract(value, evaluate(first, shiftPeriod(frequency, period, -1)));
      case 'previous':
        return evaluate(first, shiftPeriod(frequency, period, -1));
      case 'running':
        return running(first, period);
      case 'round': {
        const scale = 10 ** (second?.kind === 'number' ? second.value : 0);
        return value === null ? null : Math.round(value * scale) / scale;
      }
      default:
        return value === null ? null : Math.abs(value);
    }
  };

  function evaluate(part: FormulaNode, period: string): number | null {
    switch (part.kind) {
      case 'number':
        return part.value;
      case 'state':
        return null;
      case 'ref': {
        const own = series.get(part.metric.id);
        // A metric tracked more often is read bare through its roll-up over the period
        if (isFiner(part.metric)) return part.metric.rollup ? rolledUp(part.metric.rollup, finer(part.metric).get(period) ?? []) : null;
        const held = part.metric.frequency === frequency ? period : periodOfDay(part.metric.frequency, anchorOf(frequency, period));
        return own?.get(held) ?? null;
      }
      case 'negate': {
        const value = evaluate(part.operand, period);
        return value === null ? null : -value;
      }
      case 'binary': {
        const [left, right] = [evaluate(part.left, period), evaluate(part.right, period)];
        if (part.op === '/') return divide(left, right);
        if (part.op === '-') return subtract(left, right);
        if (left === null || right === null) return null;
        return part.op === '+' ? left + right : left * right;
      }
      default:
        return call(part, period);
    }
  }

  const results = new Map<string, number>();
  for (const period of ordered) {
    const value = finite(evaluate(node, period));
    if (value !== null) results.set(period, value);
  }
  return results;
}

function divide(left: number | null, right: number | null): number | null {
  return left === null || right === null || right === 0 ? null : left / right;
}

function subtract(left: number | null, right: number | null): number | null {
  return left === null || right === null ? null : left - right;
}

/** Each metric's numbers by period, from the values held: no data, not applicable, choices and texts left out. */
export function seriesOf(metrics: readonly LifeMetric[], values: Iterable<LifeValue>): Map<number, Map<string, number>> {
  const numeric = new Set(metrics.filter((metric) => metric.type !== 'choice' && metric.type !== 'text').map((metric) => metric.id));
  const series = new Map<number, Map<string, number>>();
  for (const value of values) {
    if (!numeric.has(value.metricId) || value.notApplicable || value.value === null) continue;
    const own = series.get(value.metricId) ?? new Map<string, number>();
    own.set(value.period, value.value);
    series.set(value.metricId, own);
  }
  return series;
}

/**
 * The values of the formula metrics among `metrics`, worked out from the others' (`values`) up to the writer's day
 * `today`, within each formula's dates and its area's (`areaOf`). A formula reading another is worked out after it; one
 * that cannot be read, or that a loop would reach, has none.
 */
export function calculatedValues(
  areaOf: (metric: LifeMetric) => LifeArea | null,
  metrics: readonly LifeMetric[],
  values: Iterable<LifeValue>,
  today: string,
  /** The formulas to work out, when not every one among `metrics`. */
  only?: ReadonlySet<number>,
  /** The writer's state spans, which `share` reads. */
  spans: readonly LifeStateSpan[] = [],
): LifeValue[] {
  const series = seriesOf(metrics, values);
  const pending = new Map<number, { metric: LifeMetric; node: FormulaNode; reads: number[] }>();
  for (const metric of metrics) {
    if (metric.type !== 'formula' || !metric.formula || (only && !only.has(metric.id))) continue;
    try {
      const node = parseFormula(metric.formula, metrics, metric.id);
      const reads: number[] = [];
      const visit = (part: FormulaNode): void => {
        if (part.kind === 'ref') reads.push(part.metric.id);
        else if (part.kind === 'negate') visit(part.operand);
        else if (part.kind === 'binary') [part.left, part.right].forEach(visit);
        else if (part.kind === 'call') part.args.forEach(visit);
      };
      visit(node);
      pending.set(metric.id, { metric, node, reads });
    } catch {
      // A formula the page cannot read has no values
    }
  }
  const calculated: LifeValue[] = [];
  for (let ready = [...pending.values()]; ready.length > 0; ready = [...pending.values()]) {
    // A formula is ready once every formula it reads has its values
    const next = ready.filter((formula) => formula.reads.every((id) => !pending.has(id)));
    if (next.length === 0) break;
    for (const { metric, node } of next) {
      pending.delete(metric.id);
      const own = evaluateFormula(node, metric.frequency, series, periodOfDay(metric.frequency, today), { spans, today });
      series.set(metric.id, own);
      const range = rangeOf(areaOf(metric), metric);
      for (const [period, value] of own) {
        if (!periodInRange(metric.frequency, period, range)) continue;
        calculated.push({ metricId: metric.id, period, value, text: null, notApplicable: false, counted: false, calculated: true });
      }
    }
  }
  return calculated;
}

/**
 * The area's values (with those of the other areas' metrics its formulas read) and its formulas' worked out among them,
 * with the other areas' formulas they read through (the same map when it has no formula). `metrics` are the area's and
 * any others' (`lifeSources`); `areas` give another area's formula its dates; `spans` are what `share` reads.
 */
export function withCalculatedValues(
  area: LifeArea,
  metrics: readonly LifeMetric[],
  values: ReadonlyMap<string, LifeValue>,
  today: string,
  areas: ReadonlyMap<number, LifeArea> = new Map(),
  spans: readonly LifeStateSpan[] = [],
): ReadonlyMap<string, LifeValue> {
  const own = metrics.filter((metric) => metric.areaId === area.id && metric.type === 'formula');
  if (own.length === 0) return values;
  // The area's formulas, and every other formula they read through
  const byId = new Map(metrics.map((metric) => [metric.id, metric]));
  const needed = new Map<number, LifeMetric>();
  // Every metric read is followed; only the formulas among them are worked out
  const reads = formulaReads(metrics);
  const pending = own.map((metric) => metric.id);
  while (pending.length > 0) {
    const metric = byId.get(pending.pop()!);
    if (!metric || needed.has(metric.id)) continue;
    needed.set(metric.id, metric);
    pending.push(...(reads.get(metric.id) ?? []));
  }
  const shown = new Map(values);
  const areaOf = (metric: LifeMetric) => (metric.areaId === area.id ? area : areas.get(metric.areaId) ?? null);
  for (const value of calculatedValues(areaOf, metrics, values.values(), today, new Set(needed.keys()), spans)) shown.set(lifeCellKey(value.metricId, value.period), value);
  return shown;
}
