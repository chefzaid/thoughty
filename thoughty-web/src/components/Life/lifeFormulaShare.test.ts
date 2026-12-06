import { describe, expect, it } from 'vitest';

import type { LifeValue } from '../../services/api';
import { area, metric } from './life.test-helpers';
import { formulaForDisplay, parseFormula } from './lifeFormula';
import { readFormula } from './lifeFormulaCheck';
import { calculatedValues, evaluateFormula, withCalculatedValues } from './lifeFormulaEval';
import { formulaSuggestions } from './lifeFormulaSuggest';
import type { LifeStateSpan } from './lifeStateSpans';
import { lifeCellKey } from './lifeValues';

const span = (start: string, end: string | null, state = 'In a relationship', id = 1): LifeStateSpan => ({ id, name: `Era ${id}`, state, areaId: 3, start, end, color: null });
const spans = [span('2024-01-01', '2024-06-30'), span('2025-07-01', null), span('2024-01-01', '2024-12-31', 'Employed', 3)];
const dates = metric({ id: 1, name: 'Dates', type: 'number', minValue: null, maxValue: null, labels: [] });
const together = metric({ id: 2, name: 'Months together', type: 'formula', frequency: 'year', minValue: null, maxValue: null, labels: [], formula: 'share("In a relationship") * 12', checkIn: false });

describe('share of a period in a state', () => {
  it('reads a state in double quotes inside share, and nothing else reads one', () => {
    expect(readFormula('share("In a relationship") * 12', [dates], null, 'year')).toMatchObject({ formula: { stored: 'share("In a relationship") * 12', inputs: [] } });
    expect(readFormula('[Dates] * share( " Employed " )', [dates], null, 'month')).toMatchObject({ formula: { stored: '{1} * share( " Employed " )', inputs: [dates] } });
    expect(readFormula('"Employed" + 1', [dates], null, 'year')).toEqual({ problem: { key: 'lifeFormulaStateOutsideShare', at: 0 } });
    expect(readFormula('round("Employed")', [dates], null, 'year')).toEqual({ problem: { key: 'lifeFormulaStateOutsideShare', at: 6 } });
    expect(readFormula('share([Dates])', [dates], null, 'month')).toEqual({ problem: { key: 'lifeFormulaShareState', at: 0, params: undefined } });
    expect(readFormula('share("{1}")', [dates], null, 'year')).toEqual({ problem: { key: 'lifeFormulaStateInvalid', at: 6, params: undefined } });
    expect(readFormula('share("Employed)', [dates], null, 'year')).toEqual({ problem: { key: 'lifeFormulaUnclosed', at: 6, params: undefined } });
    expect(formulaForDisplay('share("A") + {1}', [dates])).toBe('share("A") + [Dates]');
  });

  it('works out the share of each period spent in the state, overlaps once, the current one up to today', () => {
    const yearly = evaluateFormula(parseFormula('share("in a relationship") * 12', []), 'year', new Map(), '2026', { spans, today: '2026-03-31' });
    expect([...yearly.keys()].sort()).toEqual(['2024', '2025', '2026']);
    expect(yearly.get('2024')).toBeCloseTo((182 / 366) * 12, 5);
    expect(yearly.get('2025')).toBeCloseTo((184 / 365) * 12, 5);
    expect(yearly.get('2026')).toBe(12);
    const monthly = evaluateFormula(parseFormula('{1} * share("Employed")', [dates]), 'month', new Map([[1, new Map([['2024-02', 4], ['2025-02', 3]])]]), '2026-03', { spans, today: '2026-03-31' });
    expect(monthly.get('2024-02')).toBe(4);
    expect(monthly.get('2025-02')).toBe(0);
    // Without spans, share has nothing to measure
    expect(evaluateFormula(parseFormula('share("Employed")', []), 'year', new Map(), '2026').size).toBe(0);
  });

  it('gives a formula reading only states its values on the area’s page, within its dates', () => {
    const values = new Map<string, LifeValue>();
    const shown = withCalculatedValues(area({ id: 1, startsOn: '2025-01-01' }), [dates, together], values, '2026-03-31', new Map(), spans);
    expect([...shown.values()].map((value) => [value.period, value.value, value.calculated])).toEqual([['2025', expect.closeTo((184 / 365) * 12, 5), true], ['2026', 12, true]]);
    expect(shown.get(lifeCellKey(2, '2024'))).toBeUndefined();
    expect(calculatedValues(() => null, [together], [], '2026-03-31')).toEqual([]);
  });

  it('suggests the states of the writer’s eras after an open quote', () => {
    expect(formulaSuggestions('share("in', 9, [dates], null, ['In a relationship', 'Employed', 'Injured'])).toEqual({
      from: 6, to: 9, items: [
        { kind: 'state', key: 'state-In a relationship', label: 'In a relationship', insert: '"In a relationship"' },
        { kind: 'state', key: 'state-Injured', label: 'Injured', insert: '"Injured"' },
      ],
    });
    expect(formulaSuggestions('share("")', 7, [dates], null, ['Employed'])).toMatchObject({ from: 6, to: 8, items: [{ insert: '"Employed"' }] });
    expect(formulaSuggestions('share("A") + sh', 16, [dates], null, ['A']).items.map((item) => item.label)).toEqual(['share( )']);
  });
});
