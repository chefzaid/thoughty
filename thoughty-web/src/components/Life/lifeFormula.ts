import type { LifeMetric } from '../../services/api';

/**
 * The formula language of calculated metrics (ADR 0031), read by a small hand-written parser, never `eval`. The editor
 * shows a formula with the metrics it reads by name in brackets (`ratio([Savings], [Income]) * 100`); the API keeps
 * them by id in braces (`ratio({14}, {12}) * 100`), so a rename never breaks one. The server reads the kept form with the
 * same grammar and the same rules.
 */

export type FormulaNode =
  | { readonly kind: 'number'; readonly value: number }
  | { readonly kind: 'ref'; readonly metric: LifeMetric; readonly at: number; readonly end: number }
  | { readonly kind: 'state'; readonly state: string; readonly at: number }
  | { readonly kind: 'negate'; readonly operand: FormulaNode }
  | { readonly kind: 'binary'; readonly op: '+' | '-' | '*' | '/'; readonly left: FormulaNode; readonly right: FormulaNode }
  | { readonly kind: 'call'; readonly name: FormulaFunction; readonly args: readonly FormulaNode[]; readonly at: number };

/** The built-in functions with the arguments each takes; an aggregate reads a metric tracked more often as all its values in the period. */
export const FORMULA_FUNCTIONS = {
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
export type FormulaFunction = keyof typeof FORMULA_FUNCTIONS;
export const FORMULA_FUNCTION_NAMES = Object.keys(FORMULA_FUNCTIONS) as FormulaFunction[];

/** The longest formula the API keeps, and how deep one may nest. */
export const FORMULA_MAX_LENGTH = 1000;
const MAX_DEPTH = 50;

/** Why a formula cannot be read: a translation key with its parameters, and where (character index). */
export interface FormulaProblem {
  readonly key: string;
  readonly params?: Record<string, string | number>;
  readonly at: number | null;
}

export class FormulaError extends Error {
  constructor(readonly problem: FormulaProblem) {
    super(problem.key);
    this.name = 'FormulaError';
  }
}

const fail = (key: string, at: number | null, params?: FormulaProblem['params']): never => {
  throw new FormulaError({ key, at, params });
};

type Token =
  | { kind: 'number'; value: number; at: number; end: number }
  | { kind: 'name'; name: string; at: number; end: number }
  | { kind: 'id'; id: number; at: number; end: number }
  | { kind: 'state'; state: string; at: number; end: number }
  | { kind: 'word'; word: string; at: number; end: number }
  | { kind: 'symbol'; symbol: string; at: number; end: number }
  | { kind: 'end'; at: number; end: number };

const SYMBOLS: Readonly<Record<string, string>> = { '+': '+', '-': '-', '−': '-', '*': '*', '×': '*', '/': '/', '÷': '/', '(': '(', ')': ')', ',': ',', ';': ',' };

/**
 * The formula's parts with where each lies; a name in brackets doubles a bracket it holds (`[A ]] B]`), and a state is in
 * double quotes (`"Employed"`), read only by `share`.
 */
export function tokenizeFormula(text: string): Token[] {
  const tokens: Token[] = [];
  const pattern = /\s+|(\d+(?:\.\d+)?|\.\d+)|\[((?:[^\]]|\]\])*)\]|\{(\d{1,9})\}|"([^"]*)"|([A-Za-z]+)|(.)/gy;
  for (let match = pattern.exec(text); match; match = pattern.exec(text)) {
    const [whole, number, name, id, state, word, other] = match;
    const at = match.index;
    const end = at + whole.length;
    if (number !== undefined) tokens.push({ kind: 'number', value: Number(number), at, end });
    else if (name !== undefined) tokens.push({ kind: 'name', name: name.replaceAll(']]', ']'), at, end });
    else if (id !== undefined) tokens.push({ kind: 'id', id: Number(id), at, end });
    else if (state !== undefined) tokens.push({ kind: 'state', state: state.trim(), at, end });
    else if (word !== undefined) tokens.push({ kind: 'word', word: word.toLowerCase(), at, end });
    else if (other !== undefined) {
      if (other === '[' || other === '"') fail('lifeFormulaUnclosed', at);
      const symbol = SYMBOLS[other];
      if (!symbol) fail('lifeFormulaUnexpected', at, { text: other });
      tokens.push({ kind: 'symbol', symbol: symbol!, at, end });
    }
  }
  tokens.push({ kind: 'end', at: text.length, end: text.length });
  return tokens;
}

const plain = (name: string) => name.trim().toLocaleLowerCase();

/** The metric a formula of `self` names: one of the area's, a tracked one first, never `self`. */
export function metricNamed(metrics: readonly LifeMetric[], name: string, self: number | null): LifeMetric | undefined {
  const named = metrics.filter((metric) => metric.id !== self && plain(metric.name) === plain(name));
  return named.find((metric) => !metric.archived) ?? named[0];
}

const isFunction = (word: string): word is FormulaFunction => Object.hasOwn(FORMULA_FUNCTIONS, word);

/**
 * Reads a formula of the metric `self` (null for a new one) among the area's `metrics`, written with names (as the
 * editor shows it) or ids (as the API keeps it). Throws a `FormulaError` saying what is wrong and where.
 */
export function parseFormula(text: string, metrics: readonly LifeMetric[], self: number | null = null): FormulaNode {
  if (text.trim() === '') fail('lifeFormulaEmpty', null);
  const tokens = tokenizeFormula(text);
  let position = 0;
  const peek = () => tokens[position]!;
  const isSymbol = (symbol: string) => { const token = peek(); return token.kind === 'symbol' && token.symbol === symbol; };
  const expect = (symbol: string) => {
    if (!isSymbol(symbol)) fail('lifeFormulaExpected', peek().at, { text: symbol });
    position += 1;
  };
  const reference = (metric: LifeMetric | undefined, token: Token, shown: string): FormulaNode =>
    (metric ? { kind: 'ref', metric, at: token.at, end: token.end } : fail('lifeFormulaUnknownMetric', token.at, { name: shown }));

  const sum = (depth: number): FormulaNode => {
    let left = product(depth);
    while (isSymbol('+') || isSymbol('-')) {
      const op = (tokens[position++] as { symbol: '+' | '-' }).symbol;
      left = { kind: 'binary', op, left, right: product(depth) };
    }
    return left;
  };
  const product = (depth: number): FormulaNode => {
    let left = unary(depth);
    while (isSymbol('*') || isSymbol('/')) {
      const op = (tokens[position++] as { symbol: '*' | '/' }).symbol;
      left = { kind: 'binary', op, left, right: unary(depth) };
    }
    return left;
  };
  const unary = (depth: number): FormulaNode => {
    if (depth > MAX_DEPTH) fail('lifeFormulaTooDeep', peek().at);
    if (isSymbol('-') || isSymbol('+')) {
      const negative = (tokens[position++] as { symbol: string }).symbol === '-';
      const operand = unary(depth + 1);
      return negative ? { kind: 'negate', operand } : operand;
    }
    return primary(depth);
  };
  const call = (word: string, at: number, depth: number): FormulaNode => {
    if (!isFunction(word)) return fail('lifeFormulaUnknownFunction', at, { name: word });
    expect('(');
    const args: FormulaNode[] = [];
    if (!isSymbol(')')) {
      args.push(sum(depth + 1));
      while (isSymbol(',')) {
        position += 1;
        args.push(sum(depth + 1));
      }
    }
    expect(')');
    const { min, max } = FORMULA_FUNCTIONS[word];
    if (args.length < min || args.length > max) {
      let key = 'lifeFormulaArgumentsRange';
      if (min === max) key = min === 1 ? 'lifeFormulaArgumentsSingle' : 'lifeFormulaArgumentsMany';
      fail(key, at, { name: word, count: min, max });
    }
    return { kind: 'call', name: word, args, at };
  };
  const primary = (depth: number): FormulaNode => {
    const token = peek();
    position += 1;
    switch (token.kind) {
      case 'number':
        return { kind: 'number', value: token.value };
      case 'name': {
        const metric = metricNamed(metrics, token.name, self);
        if (!metric && metrics.some((each) => each.id === self && plain(each.name) === plain(token.name))) return fail('lifeFormulaSelf', token.at);
        return reference(metric, token, token.name);
      }
      case 'id':
        if (token.id === self) return fail('lifeFormulaSelf', token.at);
        return reference(metrics.find((metric) => metric.id === token.id), token, String(token.id));
      case 'state':
        return { kind: 'state', state: token.state, at: token.at };
      case 'word':
        return call(token.word, token.at, depth);
      case 'symbol':
        if (token.symbol !== '(') return fail('lifeFormulaUnexpected', token.at, { text: token.symbol });
        {
          const inner = sum(depth + 1);
          expect(')');
          return inner;
        }
      default:
        return fail('lifeFormulaEnd', token.at);
    }
  };

  const formula = sum(0);
  if (peek().kind !== 'end') fail('lifeFormulaTrailing', peek().at);
  return formula;
}

/** A metric's name as a formula shows it: in brackets, a bracket in the name doubled. */
export const formulaName = (name: string): string => `[${name.replaceAll(']', ']]')}]`;

/** A kept formula as the editor shows it: each `{id}` as the metric's name in brackets (`[?]` for one no longer there). */
export function formulaForDisplay(stored: string, metrics: readonly LifeMetric[]): string {
  return stored.replaceAll(/\{(\d{1,9})\}/g, (_match, id: string) => formulaName(metrics.find((metric) => metric.id === Number(id))?.name ?? '?'));
}

/** A formula as the API keeps it: each name in brackets as its metric's id in braces, the rest as typed (trimmed). */
export function formulaForStorage(text: string, node: FormulaNode): string {
  const refs: { at: number; end: number; id: number }[] = [];
  const visit = (part: FormulaNode): void => {
    if (part.kind === 'ref') refs.push({ at: part.at, end: part.end, id: part.metric.id });
    else if (part.kind === 'negate') visit(part.operand);
    else if (part.kind === 'binary') [part.left, part.right].forEach(visit);
    else if (part.kind === 'call') part.args.forEach(visit);
  };
  visit(node);
  let stored = text;
  for (const ref of refs.sort((left, right) => right.at - left.at)) stored = `${stored.slice(0, ref.at)}{${ref.id}}${stored.slice(ref.end)}`;
  return stored.trim();
}

/** The metrics a formula reads, each once, in the order they first appear. */
export function formulaInputs(node: FormulaNode): LifeMetric[] {
  const found = new Map<number, LifeMetric>();
  const visit = (part: FormulaNode): void => {
    if (part.kind === 'ref') found.set(part.metric.id, part.metric);
    else if (part.kind === 'negate') visit(part.operand);
    else if (part.kind === 'binary') [part.left, part.right].forEach(visit);
    else if (part.kind === 'call') part.args.forEach(visit);
  };
  visit(node);
  return [...found.values()];
}
