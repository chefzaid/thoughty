import type { LifeMetric } from '../../services/api';
import { FORMULA_FUNCTION_NAMES, formulaName, type FormulaFunction } from './lifeFormula';

/** A suggestion of the formula editor: a metric of the area, a built-in function or a state, and the text it puts in. */
export interface FormulaSuggestion {
  readonly kind: 'metric' | 'function' | 'state';
  readonly key: string;
  readonly label: string;
  readonly insert: string;
  /** A metric's id, or a function's name. */
  readonly metric?: LifeMetric;
  readonly name?: FormulaFunction;
}

/** What the editor offers at the caret: the suggestions, and the part of the text one replaces (`from` to `to`). */
export interface FormulaSuggestions {
  readonly from: number;
  readonly to: number;
  readonly items: readonly FormulaSuggestion[];
}

/** How many suggestions the list shows at once. */
export const MAX_SUGGESTIONS = 8;

const plain = (text: string) => text.toLocaleLowerCase().normalize('NFD').replaceAll(/\p{Diacritic}/gu, '');

/**
 * The suggestions at the caret: after an open bracket, the area's tracked metrics that hold numbers whose name holds
 * what follows it (never the metric itself); after an open quote, the states of the writer's eras (`states`) holding
 * what follows it; while a word is typed, the functions it starts. None elsewhere.
 */
export function formulaSuggestions(
  text: string,
  caret: number,
  metrics: readonly LifeMetric[],
  self: number | null,
  states: readonly string[] = [],
): FormulaSuggestions {
  const before = text.slice(0, caret);
  if ((before.match(/"/g)?.length ?? 0) % 2 === 1) {
    const open = before.lastIndexOf('"');
    const typed = plain(before.slice(open + 1));
    const items = states
      .filter((state) => plain(state).includes(typed))
      .slice(0, MAX_SUGGESTIONS)
      .map((state): FormulaSuggestion => ({ kind: 'state', key: `state-${state}`, label: state, insert: `"${state}"` }));
    // A quote closed right after the caret is replaced with the state
    return { from: open, to: text[caret] === '"' ? caret + 1 : caret, items };
  }
  const open = before.lastIndexOf('[');
  if (open >= 0 && !before.slice(open).includes(']')) {
    const typed = plain(before.slice(open + 1));
    const items = metrics
      .filter((metric) => !metric.archived && metric.id !== self && metric.type !== 'choice' && metric.type !== 'text')
      .filter((metric) => plain(metric.name).includes(typed))
      .slice(0, MAX_SUGGESTIONS)
      .map((metric): FormulaSuggestion => ({ kind: 'metric', key: `metric-${metric.id}`, label: metric.name, insert: formulaName(metric.name), metric }));
    // A bracket closed right after the caret is replaced with the name
    const to = text[caret] === ']' ? caret + 1 : caret;
    return { from: open, to, items };
  }
  const word = /[A-Za-z]+$/.exec(before);
  if (!word || text[caret] === '(') return { from: caret, to: caret, items: [] };
  const typed = word[0].toLowerCase();
  const items = FORMULA_FUNCTION_NAMES
    .filter((name) => name.startsWith(typed) && name !== typed)
    .map((name): FormulaSuggestion => ({ kind: 'function', key: `function-${name}`, label: `${name}( )`, insert: `${name}(`, name }));
  return { from: caret - typed.length, to: caret, items };
}
