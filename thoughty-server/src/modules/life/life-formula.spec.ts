import {
  checkLifeFormula,
  closesLifeFormulaLoop,
  LIFE_FORMULA_MAX_LENGTH,
  LifeFormulaError,
  lifeFormulaFromNames,
  lifeFormulaInputs,
  lifeFormulaName,
  parseLifeFormula,
  type LifeFormulaInput,
} from './life-formula';

const inputs = new Map<number, LifeFormulaInput>([
  [1, { type: 'number', frequency: 'month' }],
  [2, { type: 'rating', frequency: 'month' }],
  [3, { type: 'number', frequency: 'day' }],
  [4, { type: 'choice', frequency: 'month' }],
  [5, { type: 'text', frequency: 'year' }],
  [6, { type: 'formula', frequency: 'year' }],
  [7, { type: 'number', frequency: 'week', rollup: 'sum' }],
]);

const failure = (work: () => unknown): string => {
  try {
    work();
  } catch (error) {
    expect(error).toBeInstanceOf(LifeFormulaError);
    return (error as Error).message;
  }
  throw new Error('No error');
};

describe('parseLifeFormula', () => {
  it('reads numbers, references, the four operations with their precedence, signs and parentheses', () => {
    expect(parseLifeFormula('{1} + {2} * 2')).toEqual({
      kind: 'binary', op: '+', left: { kind: 'ref', metricId: 1, at: 0 },
      right: { kind: 'binary', op: '*', left: { kind: 'ref', metricId: 2, at: 6 }, right: { kind: 'number', value: 2 } },
    });
    expect(parseLifeFormula('-(1.5 − .5) × 2 ÷ 4')).toEqual({
      kind: 'binary', op: '/',
      left: {
        kind: 'binary', op: '*',
        left: { kind: 'negate', operand: { kind: 'binary', op: '-', left: { kind: 'number', value: 1.5 }, right: { kind: 'number', value: 0.5 } } },
        right: { kind: 'number', value: 2 },
      },
      right: { kind: 'number', value: 4 },
    });
    expect(parseLifeFormula('+3')).toEqual({ kind: 'number', value: 3 });
  });

  it('reads the built-in functions in any case, their arguments split by commas or semicolons', () => {
    expect(parseLifeFormula('RATIO({1}; {2})')).toMatchObject({ kind: 'call', name: 'ratio', args: [{ metricId: 1 }, { metricId: 2 }] });
    expect(parseLifeFormula('round(average({1}, {2}, 3), 1)')).toMatchObject({ kind: 'call', name: 'round', args: [{ kind: 'call', name: 'average' }, { value: 1 }] });
  });

  it('says why a formula cannot be read, and where', () => {
    expect(failure(() => parseLifeFormula('  '))).toBe('A formula is needed');
    expect(failure(() => parseLifeFormula('1'.repeat(LIFE_FORMULA_MAX_LENGTH + 1)))).toContain(`${LIFE_FORMULA_MAX_LENGTH} characters`);
    expect(failure(() => parseLifeFormula('{1} + [Savings]'))).toBe('“[” has no meaning here (at character 7)');
    expect(failure(() => parseLifeFormula('median({1})'))).toBe('There is no function “median” (at character 1)');
    expect(failure(() => parseLifeFormula('sum {1}'))).toBe('“(” was expected (at character 5)');
    expect(failure(() => parseLifeFormula('ratio({1})'))).toContain('ratio takes 2 argument(s)');
    expect(failure(() => parseLifeFormula('round({1}, 1, 2)'))).toContain('round takes 1 to 2 argument(s)');
    expect(failure(() => parseLifeFormula('({1} + 2'))).toBe('“)” was expected (at character 9)');
    expect(failure(() => parseLifeFormula('{1} +'))).toBe('The formula ends too soon (at character 6)');
    expect(failure(() => parseLifeFormula('* 2'))).toBe('“*” was not expected here (at character 1)');
    expect(failure(() => parseLifeFormula('{1} {2}'))).toBe('Something follows the end of the formula (at character 5)');
    expect(failure(() => parseLifeFormula(`${'('.repeat(60)}1${')'.repeat(60)}`))).toContain('nests too deeply');
  });
});

describe('checkLifeFormula', () => {
  const check = (text: string, frequency: LifeFormulaInput['frequency'] = 'month') => checkLifeFormula(parseLifeFormula(text), frequency, inputs);

  it('takes the area’s metrics that hold numbers, formulas included, and coarser ones as they are', () => {
    expect(() => check('ratio({1}, {2}) * 100 + {6} - abs(-{1})')).not.toThrow();
    expect(() => check('change({1}) + previous({2}) + running({1})')).not.toThrow();
  });

  it('reads a metric tracked more often only straight inside an aggregate', () => {
    expect(() => check('sum({3}) + average({3}, {1}) + count({3}) + last({3}) + min({3}) + max({3})')).not.toThrow();
    expect(failure(() => check('{3} * 2'))).toContain('read inside sum, average, min, max, count or last');
    expect(failure(() => check('sum({3} * 2)'))).toContain('read inside sum');
    expect(failure(() => check('round({3})'))).toContain('read inside sum');
    expect(() => check('{1}', 'year')).toThrow(LifeFormulaError);
  });

  it('reads a metric tracked more often bare when it rolls up', () => {
    expect(() => check('{7} * 2 + round({7})')).not.toThrow();
    expect(() => check('{7} + {1}', 'year')).toThrow(LifeFormulaError);
    expect(() => check('{7} / 52', 'year')).not.toThrow();
  });

  it('refuses a metric not the writer’s, a choice, a text and a round past 6 digits', () => {
    expect(failure(() => check('{9}'))).toBe('This metric is not another of yours (at character 1)');
    expect(failure(() => check('{4} + 1'))).toContain('A choice or a text');
    expect(failure(() => check('1 + {5}'))).toContain('A choice or a text');
    expect(failure(() => check('round({1}, 7)'))).toContain('from 0 to 6');
    expect(failure(() => check('round({1}, 1.5)'))).toContain('from 0 to 6');
    expect(failure(() => check('round({1}, {2})'))).toContain('from 0 to 6');
    expect(() => check('round({1}, 2)')).not.toThrow();
  });
});

describe('share of a period in a state', () => {
  const check = (text: string) => checkLifeFormula(parseLifeFormula(text), 'month', inputs);

  it('reads a state in double quotes, trimmed, inside share, and no metric', () => {
    expect(parseLifeFormula('share( " In a relationship " ) * 12')).toMatchObject({
      kind: 'binary', left: { kind: 'call', name: 'share', args: [{ kind: 'state', state: 'In a relationship', at: 7 }] },
    });
    expect(() => check('share("Employed") * 100 + {1}')).not.toThrow();
    expect(lifeFormulaInputs(parseLifeFormula('share("Employed") + {1}'))).toEqual([1]);
  });

  it('refuses a state outside share, share without one, and a state it cannot name', () => {
    expect(failure(() => check('"Employed" + 1'))).toBe('A state in quotes is read only by share (at character 1)');
    expect(failure(() => check('sum("Employed")'))).toBe('A state in quotes is read only by share (at character 5)');
    expect(failure(() => check('share({1})'))).toBe('share reads a state in double quotes, such as share("Employed") (at character 1)');
    expect(failure(() => check('share("")'))).toContain('A state has 1 to 50 characters');
    expect(failure(() => check(`share("${'x'.repeat(51)}")`))).toContain('A state has 1 to 50 characters');
    expect(failure(() => check('share("{1}")'))).toContain('without quotes, brackets or braces');
    expect(failure(() => parseLifeFormula('share("Employed)'))).toBe('“"” has no meaning here (at character 7)');
    expect(failure(() => parseLifeFormula('share("A", "B")'))).toContain('share takes 1 argument(s)');
  });
});

describe('formula inputs and loops', () => {
  it('lists the metrics a formula reads, each once', () => {
    expect(lifeFormulaInputs(parseLifeFormula('-{2} + sum({1}, {2}) / ({3} - 1)'))).toEqual([2, 1, 3]);
  });

  it('finds a loop through other formulas, and none without one', () => {
    const reads = new Map([[10, [11]], [11, [1, 12]], [12, [2]]]);
    expect(closesLifeFormulaLoop(12, [10], reads)).toBe(true);
    expect(closesLifeFormulaLoop(10, [1, 2], reads)).toBe(false);
    expect(closesLifeFormulaLoop(13, [11, 11, 12], reads)).toBe(false);
  });

  it('writes a name in brackets and reads names back as ids', () => {
    expect(lifeFormulaName('Odd ] name')).toBe('[Odd ]] name]');
    const ids = new Map([['savings', 4], ['odd ] name', 7]]);
    expect(lifeFormulaFromNames('ratio([Savings], [Odd ]] name]) * 100 + [Unknown]', (name) => ids.get(name.toLowerCase())))
      .toBe('ratio({4}, {7}) * 100 + {0}');
  });
});
