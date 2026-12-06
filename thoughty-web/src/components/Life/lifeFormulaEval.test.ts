import { describe, expect, it } from 'vitest';

import type { LifeValue } from '../../services/api';
import { area, metric } from './life.test-helpers';
import { parseFormula } from './lifeFormula';
import { calculatedValues, evaluateFormula, seriesOf, withCalculatedValues } from './lifeFormulaEval';
import { heatScaleOf } from './lifeHeat';
import { hasShares, lifeMetricStats } from './lifeStats';
import { lifeCellKey } from './lifeValues';

const number = (id: number, name: string, frequency: 'day' | 'week' | 'month' | 'quarter' | 'year' = 'month') =>
  metric({ id, name, type: 'number', frequency, minValue: null, maxValue: null, labels: [] });
const formula = (id: number, name: string, text: string, frequency: 'day' | 'week' | 'month' | 'quarter' | 'year' = 'month') =>
  metric({ id, name, type: 'formula', frequency, minValue: null, maxValue: null, labels: [], formula: text, checkIn: false });
const value = (metricId: number, period: string, amount: number | null, notApplicable = false): LifeValue =>
  ({ metricId, period, value: amount, text: null, notApplicable, counted: false });

const income = number(1, 'Income');
const savings = number(2, 'Savings');
const steps = number(3, 'Steps', 'day');
const bonus = number(4, 'Bonus', 'year');
const weekly = number(5, 'Runs', 'week');
const metrics = [income, savings, steps, bonus, weekly];
const values = [
  value(1, '2026-01', 2000), value(1, '2026-02', 2000), value(1, '2026-03', 0), value(1, '2026-04', 2500),
  value(2, '2026-01', 200), value(2, '2026-02', 300), value(2, '2026-03', 100), value(2, '2026-04', null, true),
  value(3, '2026-01-30', 4000), value(3, '2026-01-31', 6000), value(3, '2026-02-01', 8000),
  value(4, '2025', 1200), value(4, '2026', 600),
  value(5, '2025-12-29', 2), value(5, '2026-01-26', 3),
];

const run = (text: string, frequency: 'month' | 'year' | 'quarter' = 'month', current = '2026-06') => Object.fromEntries(
  evaluateFormula(parseFormula(text, metrics), frequency, seriesOf(metrics, values), current),
);

describe('evaluating a formula', () => {
  it('works out each period an input has a value in, leaving out no data, not applicable and a division by zero', () => {
    expect(run('[Savings] / [Income] * 100')).toEqual({ '2026-01': 10, '2026-02': 15 });
    expect(run('ratio([Savings], [Income])')).toEqual({ '2026-01': 0.1, '2026-02': 0.15 });
    expect(run('[Income] - [Savings] + -1')).toEqual({ '2026-01': 1799, '2026-02': 1699, '2026-03': -101 });
  });

  it('reads a metric tracked less often in the period holding it, up to the current period', () => {
    expect(run('[Income] + [Bonus] / 12')).toEqual({ '2026-01': 2050, '2026-02': 2050, '2026-03': 50, '2026-04': 2550 });
    // Every month of the bonus’s years, the current one last
    expect(Object.keys(run('[Bonus] / 12', 'month', '2026-02'))).toHaveLength(14);
  });

  it('aggregates a metric tracked more often over the period, a week in its fourth day’s month', () => {
    expect(run('sum([Steps])')).toEqual({ '2026-01': 10000, '2026-02': 8000 });
    expect(run('average([Steps]) + 0')).toEqual({ '2026-01': 5000, '2026-02': 8000 });
    expect(run('min([Steps], 5000) + max([Steps])')).toEqual({ '2026-01': 10000, '2026-02': 13000 });
    expect(run('count([Steps]) + last([Steps])')).toEqual({ '2026-01': 6002, '2026-02': 8001 });
    expect(run('sum([Runs])')).toEqual({ '2026-01': 5 });
    expect(run('sum([Runs])', 'year')).toEqual({ 2026: 5 });
    expect(run('sum([Income], [Savings])')).toEqual({ '2026-01': 2200, '2026-02': 2300, '2026-03': 100, '2026-04': 2500 });
    expect(run('sum([Savings])', 'quarter')).toEqual({ '2026-Q1': 600 });
    expect(run('count([Savings])', 'quarter')).toEqual({ '2026-Q1': 3 });
  });

  it('reads the period before, the change since it, a running total, a rounding and a size', () => {
    expect(run('change([Income])')).toEqual({ '2026-02': 0, '2026-03': -2000, '2026-04': 2500 });
    expect(run('previous([Savings])')).toEqual({ '2026-02': 200, '2026-03': 300 });
    expect(run('running([Savings])')).toEqual({ '2026-01': 200, '2026-02': 500, '2026-03': 600 });
    expect(run('previous(running([Savings]))')).toEqual({ '2026-02': 200, '2026-03': 500 });
    expect(run('round([Savings] / 3) + round([Savings] / 3, 2) + abs(-[Income])')).toEqual({ '2026-01': 2133.67, '2026-02': 2200, '2026-03': 66.33 });
  });
});

describe('the area’s calculated values', () => {
  const rate = formula(10, 'Rate', '{2} / {1} * 100');
  const yearlyRate = formula(11, 'Yearly rate', 'average({10})', 'year');

  it('works a formula reading another out after it, within its dates, flagged as calculated', () => {
    const shown = calculatedValues(() => area(), [...metrics, yearlyRate, rate], values, '2026-06-15');
    expect(shown).toEqual([
      { metricId: 10, period: '2026-01', value: 10, text: null, notApplicable: false, counted: false, calculated: true },
      { metricId: 10, period: '2026-02', value: 15, text: null, notApplicable: false, counted: false, calculated: true },
      { metricId: 11, period: '2026', value: 12.5, text: null, notApplicable: false, counted: false, calculated: true },
    ]);
    const dated = calculatedValues(() => area(), [...metrics, { ...rate, startsOn: '2026-02-01' }], values, '2026-06-15');
    expect(dated.map((each) => each.period)).toEqual(['2026-02']);
  });

  it('leaves out a formula it cannot read and one a loop would reach', () => {
    const broken = formula(12, 'Broken', '{99} + 1');
    const loopA = formula(13, 'A', '{14} + 1');
    const loopB = formula(14, 'B', '{13} + 1');
    expect(calculatedValues(() => area(), [...metrics, broken, loopA, loopB, { ...rate, formula: null }], values, '2026-06-15')).toEqual([]);
  });

  it('adds the formulas’ values to the area’s, and keeps the same map without a formula', () => {
    const map = new Map(values.map((each) => [lifeCellKey(each.metricId, each.period), each]));
    expect(withCalculatedValues(area(), metrics, map, '2026-06-15')).toBe(map);
    const shown = withCalculatedValues(area(), [...metrics, rate], map, '2026-06-15');
    expect(shown.get(lifeCellKey(10, '2026-02'))).toMatchObject({ value: 15, calculated: true });
    expect(shown.size).toBe(map.size + 2);
  });
});

describe('a formula’s scores', () => {
  it('averages its values like a number’s, with no share of periods and nothing missing', () => {
    const rate = formula(10, 'Rate', '{2} / {1} * 100');
    const map = withCalculatedValues(area(), [...metrics, rate], new Map(values.map((each) => [lifeCellKey(each.metricId, each.period), each])), '2026-06-15');
    const stats = lifeMetricStats(area(), rate, [...metrics, rate], map, '2026-06-15');
    expect(stats.current.allTime).toMatchObject({ count: 2, missing: 0, average: 12.5, lowest: { value: 10 }, highest: { value: 15 } });
    expect(hasShares(rate)).toBe(false);
    expect(heatScaleOf(rate, [10, 15])).toEqual({ low: 10, high: 15 });
  });
});
