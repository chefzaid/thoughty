import type { LifeMetricFrequency, LifeMetricType } from '@/database/entities';

/**
 * The formula language of calculated metrics (ADR 0031): a small grammar read by a hand-written parser, never `eval`.
 * Formulas are kept with their references by id (`{12}`); the web shows and reads them by name (`[Savings]`).
 *
 * ```
 * formula   := sum
 * sum       := product (('+' | '-') product)*
 * product   := unary (('*' | '/' | '×' | '÷') unary)*
 * unary     := ('-' | '+') unary | primary
 * primary   := number | '{' id '}' | '"' state '"' | name '(' arguments? ')' | '(' sum ')'
 * arguments := sum ((',' | ';') sum)*
 * ```
 *
 * Numbers take a point for decimals. A state in double quotes is read only by `share` (slice 14): the share of the period the
 * writer spent in that state, from their life eras. This file is the server's half: it reads a formula and checks it against the
 * writer's metrics; the values are worked out in the browser (`lifeFormulaEval.ts`), as the scores are.
 */

/** A part of a formula, as read. */
export type LifeFormulaNode =
  | { readonly kind: 'number'; readonly value: number }
  | { readonly kind: 'ref'; readonly metricId: number; readonly at: number }
  | { readonly kind: 'state'; readonly state: string; readonly at: number }
  | { readonly kind: 'negate'; readonly operand: LifeFormulaNode }
  | { readonly kind: 'binary'; readonly op: '+' | '-' | '*' | '/'; readonly left: LifeFormulaNode; readonly right: LifeFormulaNode }
  | { readonly kind: 'call'; readonly name: LifeFormulaFunction; readonly args: readonly LifeFormulaNode[]; readonly at: number };

/**
 * The built-in functions, with how many arguments each takes. An aggregate (sum, average, min, max, count, last) reads a
 * metric tracked more often than the formula as all its values in the formula's period.
 */
export const LIFE_FORMULA_FUNCTIONS = {
  sum: { min: 1, max: 20, aggregate: true },
  average: { min: 1, max: 20, aggregate: true },
  min: { min: 1, max: 20, aggregate: true },
  max: { min: 1, max: 20, aggregate: true },
  count: { min: 1, max: 1, aggregate: true },
  last: { min: 1, max: 1, aggregate: true },
  ratio: { min: 2, max: 2, aggregate: false },
  change: { min: 1, max: 1, aggregate: false },
  previous: { min: 1, max: 1, aggregate: false },
  running: { min: 1, max: 1, aggregate: false },
  round: { min: 1, max: 2, aggregate: false },
  abs: { min: 1, max: 1, aggregate: false },
  share: { min: 1, max: 1, aggregate: false },
} as const;
export type LifeFormulaFunction = keyof typeof LIFE_FORMULA_FUNCTIONS;

/** The longest formula kept, and the most digits `round` keeps. */
export const LIFE_FORMULA_MAX_LENGTH = 1000;
export const LIFE_FORMULA_MAX_DIGITS = 6;
/** A state as eras name it: up to 50 characters, without quotes, brackets or braces. */
const STATE_PATTERN = /^[^"[\]{}]{1,50}$/;
/** How deep a formula may nest, so reading it never runs out of stack. */
const MAX_DEPTH = 50;

/** Why a formula cannot be read or kept, with where (a character index of the formula). */
export class LifeFormulaError extends Error {
  constructor(message: string, readonly at: number | null = null) {
    super(at === null ? message : `${message} (at character ${at + 1})`);
    this.name = 'LifeFormulaError';
  }
}

type Token =
  | { kind: 'number'; value: number; at: number }
  | { kind: 'ref'; metricId: number; at: number }
  | { kind: 'state'; state: string; at: number }
  | { kind: 'name'; name: string; at: number }
  | { kind: 'symbol'; symbol: string; at: number }
  | { kind: 'end'; at: number };

const SYMBOLS: Readonly<Record<string, string>> = { '+': '+', '-': '-', '−': '-', '*': '*', '×': '*', '/': '/', '÷': '/', '(': '(', ')': ')', ',': ',', ';': ',' };

function tokenize(text: string): Token[] {
  const tokens: Token[] = [];
  const pattern = /\s+|(\d+(?:\.\d+)?|\.\d+)|\{(\d{1,9})\}|"([^"]*)"|([A-Za-z]+)|(.)/gy;
  for (let match = pattern.exec(text); match; match = pattern.exec(text)) {
    const at = match.index;
    const [, number, ref, state, name, other] = match;
    if (number !== undefined) tokens.push({ kind: 'number', value: Number(number), at });
    else if (ref !== undefined) tokens.push({ kind: 'ref', metricId: Number(ref), at });
    else if (state !== undefined) tokens.push({ kind: 'state', state: state.trim(), at });
    else if (name !== undefined) tokens.push({ kind: 'name', name: name.toLowerCase(), at });
    else if (other !== undefined) {
      const symbol = SYMBOLS[other];
      if (!symbol) throw new LifeFormulaError(`“${other}” has no meaning here`, at);
      tokens.push({ kind: 'symbol', symbol, at });
    }
  }
  tokens.push({ kind: 'end', at: text.length });
  return tokens;
}

const isFunction = (name: string): name is LifeFormulaFunction => Object.hasOwn(LIFE_FORMULA_FUNCTIONS, name);

/** Reads a formula kept with references by id (`{12}`), refusing anything outside the grammar. */
export function parseLifeFormula(text: string): LifeFormulaNode {
  if (text.trim() === '') throw new LifeFormulaError('A formula is needed');
  if (text.length > LIFE_FORMULA_MAX_LENGTH) throw new LifeFormulaError(`A formula has ${LIFE_FORMULA_MAX_LENGTH} characters at most`);
  const tokens = tokenize(text);
  let position = 0;
  const peek = () => tokens[position]!;
  const isSymbol = (symbol: string) => peek().kind === 'symbol' && (peek() as { symbol: string }).symbol === symbol;
  const expect = (symbol: string) => {
    if (!isSymbol(symbol)) throw new LifeFormulaError(`“${symbol}” was expected`, peek().at);
    position += 1;
  };

  const sum = (depth: number): LifeFormulaNode => {
    let left = product(depth);
    while (isSymbol('+') || isSymbol('-')) {
      const op = (tokens[position++] as { symbol: '+' | '-' }).symbol;
      left = { kind: 'binary', op, left, right: product(depth) };
    }
    return left;
  };
  const product = (depth: number): LifeFormulaNode => {
    let left = unary(depth);
    while (isSymbol('*') || isSymbol('/')) {
      const op = (tokens[position++] as { symbol: '*' | '/' }).symbol;
      left = { kind: 'binary', op, left, right: unary(depth) };
    }
    return left;
  };
  const unary = (depth: number): LifeFormulaNode => {
    if (depth > MAX_DEPTH) throw new LifeFormulaError('This formula nests too deeply', peek().at);
    if (isSymbol('-') || isSymbol('+')) {
      const negative = (tokens[position++] as { symbol: string }).symbol === '-';
      const operand = unary(depth + 1);
      return negative ? { kind: 'negate', operand } : operand;
    }
    return primary(depth);
  };
  const primary = (depth: number): LifeFormulaNode => {
    const token = peek();
    position += 1;
    switch (token.kind) {
      case 'number':
        return { kind: 'number', value: token.value };
      case 'ref':
        return { kind: 'ref', metricId: token.metricId, at: token.at };
      case 'state':
        return { kind: 'state', state: token.state, at: token.at };
      case 'name': {
        if (!isFunction(token.name)) throw new LifeFormulaError(`There is no function “${token.name}”`, token.at);
        expect('(');
        const args: LifeFormulaNode[] = [];
        if (!isSymbol(')')) {
          args.push(sum(depth + 1));
          while (isSymbol(',')) {
            position += 1;
            args.push(sum(depth + 1));
          }
        }
        expect(')');
        const { min, max } = LIFE_FORMULA_FUNCTIONS[token.name];
        if (args.length < min || args.length > max) throw new LifeFormulaError(`${token.name} takes ${min === max ? min : `${min} to ${max}`} argument(s)`, token.at);
        return { kind: 'call', name: token.name, args, at: token.at };
      }
      case 'symbol':
        if (token.symbol === '(') {
          const inner = sum(depth + 1);
          expect(')');
          return inner;
        }
        throw new LifeFormulaError(`“${token.symbol}” was not expected here`, token.at);
      default:
        throw new LifeFormulaError('The formula ends too soon', token.at);
    }
  };

  const formula = sum(0);
  if (peek().kind !== 'end') throw new LifeFormulaError('Something follows the end of the formula', peek().at);
  return formula;
}

/** The ids a formula reads, each once, in the order they first appear. */
export function lifeFormulaInputs(node: LifeFormulaNode): number[] {
  const ids = new Set<number>();
  const visit = (part: LifeFormulaNode): void => {
    if (part.kind === 'ref') ids.add(part.metricId);
    else if (part.kind === 'negate') visit(part.operand);
    else if (part.kind === 'binary') [part.left, part.right].forEach(visit);
    else if (part.kind === 'call') part.args.forEach(visit);
  };
  visit(node);
  return [...ids];
}

/** How often each frequency comes, from the most often: a day is the finest, a year the coarsest. */
export const LIFE_FREQUENCY_RANK: Readonly<Record<LifeMetricFrequency, number>> = { day: 0, week: 1, month: 2, quarter: 3, year: 4 };

/** What a formula needs to know of a metric it reads. */
export interface LifeFormulaInput {
  readonly type: LifeMetricType;
  readonly frequency: LifeMetricFrequency;
  /** How a daily or weekly metric rolls up into longer periods, which a formula then reads bare; null for none. */
  readonly rollup?: string | null;
}

/**
 * Checks a formula read for a metric tracked `frequency`, against the metrics it may read (`inputs`, the writer's other
 * metrics in every area, by id): each reference names one of them that holds numbers (not a choice or a text); one
 * tracked more often than the formula is read straight inside sum, average, min, max, count or last, or bare when it
 * rolls up (its roll-up over the formula's period); `round` keeps 0 to 6 digits; `share` reads one state in quotes.
 */
export function checkLifeFormula(node: LifeFormulaNode, frequency: LifeMetricFrequency, inputs: ReadonlyMap<number, LifeFormulaInput>): void {
  const visit = (part: LifeFormulaNode, inAggregate: boolean): void => {
    switch (part.kind) {
      case 'ref': {
        const input = inputs.get(part.metricId);
        if (!input) throw new LifeFormulaError('This metric is not another of yours', part.at);
        if (input.type === 'choice' || input.type === 'text') throw new LifeFormulaError('A choice or a text has no number to calculate with', part.at);
        if (LIFE_FREQUENCY_RANK[input.frequency] < LIFE_FREQUENCY_RANK[frequency] && !inAggregate && !input.rollup) {
          throw new LifeFormulaError('A metric tracked more often than the formula, without a roll-up, is read inside sum, average, min, max, count or last', part.at);
        }
        return;
      }
      case 'negate':
        return visit(part.operand, false);
      case 'binary':
        visit(part.left, false);
        return visit(part.right, false);
      case 'state':
        throw new LifeFormulaError('A state in quotes is read only by share', part.at);
      case 'call': {
        if (part.name === 'share') return checkShare(part);
        const aggregate = LIFE_FORMULA_FUNCTIONS[part.name].aggregate;
        part.args.forEach((arg) => visit(arg, aggregate));
        const digits = part.name === 'round' ? part.args[1] : undefined;
        if (digits && (digits.kind !== 'number' || !Number.isInteger(digits.value) || digits.value > LIFE_FORMULA_MAX_DIGITS)) {
          throw new LifeFormulaError(`round keeps a whole number of digits, from 0 to ${LIFE_FORMULA_MAX_DIGITS}`, part.at);
        }
        return;
      }
      default:
    }
  };
  visit(node, false);
}

/** `share` reads one state in double quotes, named as the eras name it (`share("Employed")`). */
function checkShare(part: Extract<LifeFormulaNode, { kind: 'call' }>): void {
  const [state] = part.args;
  if (state?.kind !== 'state') throw new LifeFormulaError('share reads a state in double quotes, such as share("Employed")', part.at);
  if (!STATE_PATTERN.test(state.state)) throw new LifeFormulaError('A state has 1 to 50 characters, without quotes, brackets or braces', state.at);
}

/**
 * Whether making `metricId` read `inputIds` would close a loop: one of them reads it already, directly or through other
 * formulas (`reads`: each formula metric's inputs).
 */
export function closesLifeFormulaLoop(metricId: number, inputIds: readonly number[], reads: ReadonlyMap<number, readonly number[]>): boolean {
  const seen = new Set<number>();
  const pending = [...inputIds];
  while (pending.length > 0) {
    const current = pending.pop()!;
    if (current === metricId) return true;
    if (seen.has(current)) continue;
    seen.add(current);
    pending.push(...(reads.get(current) ?? []));
  }
  return false;
}

/** A metric's name as a formula shows it: in brackets, a bracket in the name doubled (`[Savings]`). */
export const lifeFormulaName = (name: string): string => `[${name.replaceAll(']', ']]')}]`;

/** A formula written with names in brackets, each replaced by the id `idOf` gives it (`{12}`), or `{0}` (no metric) for none. */
export function lifeFormulaFromNames(text: string, idOf: (name: string) => number | undefined): string {
  return text.replaceAll(/\[((?:[^\]]|\]\])*)\]/g, (_match, name: string) => `{${idOf(name.replaceAll(']]', ']')) ?? 0}}`);
}
