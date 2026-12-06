import type { LifeMetric } from '../../services/api';
import {
  FORMULA_FUNCTIONS,
  FORMULA_MAX_LENGTH,
  FormulaError,
  formulaForStorage,
  formulaInputs,
  parseFormula,
  type FormulaNode,
  type FormulaProblem,
} from './lifeFormula';

/** How often each frequency comes, from the most often: a metric of a lower rank is tracked more often. */
export const FREQUENCY_RANK: Readonly<Record<LifeMetric['frequency'], number>> = { day: 0, week: 1, month: 2, quarter: 3, year: 4 };
/** The most digits `round` keeps. */
export const FORMULA_MAX_DIGITS = 6;
/** A state as eras name it: up to 50 characters, without quotes, brackets or braces. */
const STATE_PATTERN = /^[^"[\]{}]{1,50}$/;

/** A formula read and checked: its parts, what the API keeps, and the metrics it reads. */
export interface ReadFormula {
  readonly node: FormulaNode;
  readonly stored: string;
  readonly inputs: readonly LifeMetric[];
}

const fail = (key: string, at: number | null, params?: FormulaProblem['params']): never => {
  throw new FormulaError({ key, at, params });
};

/**
 * Checks a formula read for a metric tracked `frequency`, as the API does (ADR 0031): each metric it reads holds numbers
 * (not a choice or a text); one tracked more often than the formula is read straight inside sum, average, min, max,
 * count or last, or bare when it rolls up; `round` keeps a whole number of digits, from 0 to 6; `share` reads one state
 * in double quotes, and a state is read by nothing else.
 */
export function checkFormula(node: FormulaNode, frequency: LifeMetric['frequency']): void {
  const visit = (part: FormulaNode, inAggregate: boolean): void => {
    switch (part.kind) {
      case 'ref':
        if (part.metric.type === 'choice' || part.metric.type === 'text') fail('lifeFormulaNotNumbers', part.at, { name: part.metric.name });
        if (FREQUENCY_RANK[part.metric.frequency] < FREQUENCY_RANK[frequency] && !inAggregate && !part.metric.rollup) fail('lifeFormulaTooOften', part.at, { name: part.metric.name });
        return;
      case 'negate':
        return visit(part.operand, false);
      case 'binary':
        visit(part.left, false);
        return visit(part.right, false);
      case 'state':
        return fail('lifeFormulaStateOutsideShare', part.at);
      case 'call': {
        if (part.name === 'share') return checkShare(part);
        part.args.forEach((arg) => visit(arg, FORMULA_FUNCTIONS[part.name].aggregate));
        const digits = part.name === 'round' ? part.args[1] : undefined;
        if (digits && (digits.kind !== 'number' || !Number.isInteger(digits.value) || digits.value > FORMULA_MAX_DIGITS)) {
          fail('lifeFormulaRoundDigits', part.at, { max: FORMULA_MAX_DIGITS });
        }
        return;
      }
      default:
    }
  };
  visit(node, false);
}

/** `share` reads one state in double quotes, named as the eras name it (`share("Employed")`). */
function checkShare(part: Extract<FormulaNode, { kind: 'call' }>): void {
  const [state] = part.args;
  if (state?.kind !== 'state') return fail('lifeFormulaShareState', part.at);
  if (!STATE_PATTERN.test(state.state)) fail('lifeFormulaStateInvalid', state.at);
}

/** The ids each of the area's formulas reads, read from what the API keeps; a formula that cannot be read reads nothing. */
export function formulaReads(metrics: readonly LifeMetric[]): Map<number, number[]> {
  const reads = new Map<number, number[]>();
  for (const metric of metrics) {
    if (metric.type !== 'formula' || !metric.formula) continue;
    try {
      reads.set(metric.id, formulaInputs(parseFormula(metric.formula, metrics, metric.id)).map((input) => input.id));
    } catch {
      reads.set(metric.id, []);
    }
  }
  return reads;
}

/** The input through which `self` would read itself, through other formulas, if it read `inputs`; none without a loop. */
export function formulaLoopThrough(self: number, inputs: readonly LifeMetric[], metrics: readonly LifeMetric[]): LifeMetric | null {
  const reads = formulaReads(metrics);
  for (const input of inputs) {
    const seen = new Set<number>();
    const pending = [input.id];
    while (pending.length > 0) {
      const current = pending.pop()!;
      if (current === self) return input;
      if (seen.has(current)) continue;
      seen.add(current);
      pending.push(...(reads.get(current) ?? []));
    }
  }
  return null;
}

/**
 * Reads and checks a formula as the writer typed it, for the metric `self` (null for a new one) tracked `frequency`
 * among the area's `metrics`: what the API keeps and the metrics it reads, or the problem to show.
 */
export function readFormula(
  text: string,
  metrics: readonly LifeMetric[],
  self: number | null,
  frequency: LifeMetric['frequency'],
): { formula: ReadFormula } | { problem: FormulaProblem } {
  try {
    const node = parseFormula(text, metrics, self);
    checkFormula(node, frequency);
    const stored = formulaForStorage(text, node);
    if (stored.length > FORMULA_MAX_LENGTH) fail('lifeFormulaTooLong', null, { count: FORMULA_MAX_LENGTH });
    const inputs = formulaInputs(node);
    const loop = self === null ? null : formulaLoopThrough(self, inputs, metrics);
    if (loop) fail('lifeFormulaLoop', null, { name: loop.name });
    return { formula: { node, stored, inputs } };
  } catch (error) {
    if (error instanceof FormulaError) return { problem: error.problem };
    throw error;
  }
}
