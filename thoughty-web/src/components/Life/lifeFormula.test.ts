import { describe, expect, it } from 'vitest';

import { metric, t } from './life.test-helpers';
import { FORMULA_MAX_LENGTH, formulaForDisplay, formulaForStorage, formulaInputs, formulaName, parseFormula, tokenizeFormula, type FormulaProblem } from './lifeFormula';
import { checkFormula, formulaLoopThrough, readFormula } from './lifeFormulaCheck';
import { formulaSuggestions, MAX_SUGGESTIONS } from './lifeFormulaSuggest';

const income = metric({ id: 1, name: 'Income', type: 'number', minValue: 0, maxValue: null, labels: [] });
const savings = metric({ id: 2, name: 'Savings', type: 'number', minValue: null, maxValue: null, labels: [] });
const sleep = metric({ id: 3, name: 'Sleep', type: 'duration', frequency: 'day', unit: 'hours', minValue: null, maxValue: null, labels: [] });
const mood = metric({ id: 4, name: 'Program', type: 'choice', labels: [{ value: 1, label: 'Push' }, { value: 2, label: 'Pull' }] });
const odd = metric({ id: 5, name: 'Odd ] name', type: 'rating' });
const rate = metric({ id: 6, name: 'Savings rate', type: 'formula', unit: '%', minValue: null, maxValue: null, labels: [], formula: 'ratio({2}, {1}) * 100' });
const yearly = metric({ id: 7, name: 'Yearly rate', type: 'formula', frequency: 'year', minValue: null, maxValue: null, labels: [], formula: 'average({6})' });
const oldIncome = metric({ id: 8, name: 'Income', type: 'number', archived: true, minValue: null, maxValue: null, labels: [] });
const metrics = [income, savings, sleep, mood, odd, rate, yearly, oldIncome];

const problemOf = (text: string, self: number | null = null, frequency: 'month' | 'year' = 'month'): FormulaProblem | null => {
  const read = readFormula(text, metrics, self, frequency);
  return 'problem' in read ? read.problem : null;
};

describe('the formula parser', () => {
  it('reads names in brackets, ids in braces, numbers, operations with their precedence and functions', () => {
    expect(parseFormula('[savings] + 2 * {1}', metrics)).toMatchObject({
      kind: 'binary', op: '+', left: { kind: 'ref', metric: { id: 2 }, at: 0, end: 9 },
      right: { kind: 'binary', op: '*', left: { kind: 'number', value: 2 }, right: { kind: 'ref', metric: { id: 1 } } },
    });
    expect(parseFormula('-(1.5 − .5) × 2 ÷ 4', metrics)).toMatchObject({ kind: 'binary', op: '/', left: { op: '*', left: { kind: 'negate' } } });
    expect(parseFormula('+RATIO([Odd ]] name]; 3)', metrics)).toMatchObject({ kind: 'call', name: 'ratio', args: [{ metric: { id: 5 } }, { value: 3 }] });
    expect(tokenizeFormula('[A ]] B]')[0]).toMatchObject({ kind: 'name', name: 'A ] B' });
  });

  it('reads a name as the tracked metric first, never the formula’s own', () => {
    expect(parseFormula('[Income]', metrics)).toMatchObject({ metric: { id: 1 } });
    expect(parseFormula('[Income]', [oldIncome])).toMatchObject({ metric: { id: 8 } });
    expect(problemOf('[Savings rate] + 1', 6)).toMatchObject({ key: 'lifeFormulaSelf', at: 0 });
    expect(problemOf('{6} + 1', 6)).toMatchObject({ key: 'lifeFormulaSelf' });
  });

  it('says what is wrong and where', () => {
    expect(problemOf('   ')).toEqual({ key: 'lifeFormulaEmpty', at: null });
    expect(problemOf('[Income')).toMatchObject({ key: 'lifeFormulaUnclosed', at: 0 });
    expect(problemOf('[Income] % 2')).toMatchObject({ key: 'lifeFormulaUnexpected', at: 9, params: { text: '%' } });
    expect(problemOf('[Pay] + 1')).toMatchObject({ key: 'lifeFormulaUnknownMetric', params: { name: 'Pay' } });
    expect(problemOf('median([Income])')).toMatchObject({ key: 'lifeFormulaUnknownFunction', params: { name: 'median' } });
    expect(problemOf('sum [Income]')).toMatchObject({ key: 'lifeFormulaExpected', params: { text: '(' } });
    expect(problemOf('abs()')).toMatchObject({ key: 'lifeFormulaArgumentsSingle', params: { name: 'abs', count: 1 } });
    expect(problemOf('ratio([Income])')).toMatchObject({ key: 'lifeFormulaArgumentsMany', params: { count: 2 } });
    expect(problemOf('round([Income], 1, 2)')).toMatchObject({ key: 'lifeFormulaArgumentsRange', params: { count: 1, max: 2 } });
    expect(problemOf('[Income] +')).toMatchObject({ key: 'lifeFormulaEnd' });
    expect(problemOf('* 2')).toMatchObject({ key: 'lifeFormulaUnexpected', params: { text: '*' } });
    expect(problemOf('[Income] [Savings]')).toMatchObject({ key: 'lifeFormulaTrailing', at: 9 });
    expect(problemOf(`${'('.repeat(60)}1${')'.repeat(60)}`)).toMatchObject({ key: 'lifeFormulaTooDeep' });
    expect(problemOf(`1${' + 1'.repeat(FORMULA_MAX_LENGTH / 4)}`)).toMatchObject({ key: 'lifeFormulaTooLong' });
    // Every problem has its words in the language
    for (const key of ['lifeFormulaEmpty', 'lifeFormulaUnclosed', 'lifeFormulaTrailing', 'lifeFormulaEnd', 'lifeFormulaTooDeep']) expect(t(key)).not.toBe(key);
  });

  it('checks what the API checks: numbers only, finer metrics inside an aggregate, round’s digits, and loops', () => {
    expect(problemOf('[Program] + 1')).toMatchObject({ key: 'lifeFormulaNotNumbers', params: { name: 'Program' } });
    expect(problemOf('[Sleep] * 2')).toMatchObject({ key: 'lifeFormulaTooOften', params: { name: 'Sleep' } });
    expect(problemOf('average([Sleep]) + count([Sleep]) + last([Sleep])')).toBeNull();
    expect(problemOf('round([Income], 7)')).toMatchObject({ key: 'lifeFormulaRoundDigits', params: { max: 6 } });
    expect(problemOf('round([Income], [Savings])')).toMatchObject({ key: 'lifeFormulaRoundDigits' });
    expect(problemOf('[Income]', null, 'year')).toMatchObject({ key: 'lifeFormulaTooOften' });
    expect(problemOf('[Yearly rate] + 1', 6)).toEqual({ key: 'lifeFormulaLoop', at: null, params: { name: 'Yearly rate' } });
    expect(formulaLoopThrough(6, [income], metrics)).toBeNull();
    expect(() => checkFormula(parseFormula('change([Savings rate]) + running(1) + previous(abs(-1))', metrics), 'month')).not.toThrow();
  });

  it('keeps a formula by ids and shows it by names, whatever they are called since', () => {
    const typed = '  ratio([Savings],[Income] )×100 ';
    const read = readFormula(typed, metrics, null, 'month');
    expect(read).toMatchObject({ formula: { stored: 'ratio({2},{1} )×100', inputs: [savings, income] } });
    expect(formulaForStorage('[Odd ]] name] + 1', parseFormula('[Odd ]] name] + 1', metrics))).toBe('{5} + 1');
    expect(formulaForDisplay('ratio({2}, {1}) * 100 + {99}', [{ ...savings, name: 'Saved' }, income])).toBe('ratio([Saved], [Income]) * 100 + [?]');
    expect(formulaName('A ] B')).toBe('[A ]] B]');
    expect(formulaInputs(parseFormula('[Income] + sum([Income], [Savings])', metrics)).map((each) => each.id)).toEqual([1, 2]);
  });
});

describe('the formula suggestions', () => {
  it('lists the area’s tracked metrics holding numbers after a bracket, by any part of their name', () => {
    const after = formulaSuggestions('1 + [sav', 8, metrics, 6);
    expect(after).toMatchObject({ from: 4, to: 8 });
    expect(after.items.map((item) => item.label)).toEqual(['Savings']);
    expect(formulaSuggestions('[', 1, metrics, null).items.map((item) => item.label)).toEqual(['Income', 'Savings', 'Sleep', 'Odd ] name', 'Savings rate', 'Yearly rate']);
    expect(formulaSuggestions('[Inc]', 4, metrics, null)).toMatchObject({ from: 0, to: 5, items: [{ insert: '[Income]' }] });
    expect(formulaSuggestions('[Income] + 1', 12, metrics, null).items).toEqual([]);
    const many = Array.from({ length: 12 }, (_, index) => metric({ id: 100 + index, name: `M${index}` }));
    expect(formulaSuggestions('[M', 2, many, null).items).toHaveLength(MAX_SUGGESTIONS);
  });

  it('lists the functions a word starts, but not once it is complete or opened', () => {
    expect(formulaSuggestions('ro', 2, metrics, null)).toMatchObject({ from: 0, to: 2, items: [{ kind: 'function', insert: 'round(', label: 'round( )' }] });
    expect(formulaSuggestions('1 + m', 5, metrics, null).items.map((item) => item.name)).toEqual(['min', 'max']);
    expect(formulaSuggestions('abs', 3, metrics, null).items).toEqual([]);
    expect(formulaSuggestions('su(', 2, metrics, null).items).toEqual([]);
    expect(formulaSuggestions('1 + ', 4, metrics, null).items).toEqual([]);
  });
});
