import { describe, expect, it } from 'vitest';

import type { LifeValue } from '../../services/api';
import { area, metric } from './life.test-helpers';
import { areaScores, countsIn, isScored, latestPeriods, lifeScoreBoard, metricScore, periodBefore, scoreScaleOf } from './lifeAreaScores';
import { lifeCellKey } from './lifeValues';

const value = (metricId: number, period: string, number: number | null, notApplicable = false): LifeValue =>
  ({ metricId, period, value: number, text: null, notApplicable, counted: false });
const valuesMap = (values: LifeValue[]) => new Map(values.map((each) => [lifeCellKey(each.metricId, each.period), each]));

describe('metric scores', () => {
  it('scores a metric on a scale with a better way, from 0 at its worst end to 10 at its best', () => {
    const happiness = metric();
    expect(scoreScaleOf(happiness)).toEqual({ low: 1, high: 5 });
    expect(metricScore(happiness, { low: 1, high: 5 }, 4)).toBe(7.5);
    expect(metricScore(metric({ direction: 'lower' }), { low: 1, high: 5 }, 4)).toBe(2.5);
    expect(metricScore(happiness, { low: 1, high: 5 }, 9)).toBe(10);
    expect(scoreScaleOf(metric({ type: 'boolean', minValue: 0, maxValue: 1 }))).toEqual({ low: 0, high: 1 });
    expect(scoreScaleOf(metric({ type: 'number', minValue: 0, maxValue: 100 }))).toEqual({ low: 0, high: 100 });
  });

  it('leaves out metrics without a better way, a range, a number, or a weight, and roll-ups', () => {
    expect(isScored(metric({ direction: 'neutral' }))).toBe(false);
    expect(isScored(metric({ type: 'number', minValue: null, maxValue: null }))).toBe(false);
    expect(isScored(metric({ type: 'choice' }))).toBe(false);
    expect(isScored(metric({ type: 'text' }))).toBe(false);
    expect(isScored(metric({ scoreWeight: 0 }))).toBe(false);
    expect(isScored(metric({ rollupOf: { metricId: 2, rollup: 'average' } }))).toBe(false);
  });

  it('counts a metric in periods as long as its own or longer', () => {
    expect(countsIn('day', 'month')).toBe(true);
    expect(countsIn('month', 'month')).toBe(true);
    expect(countsIn('quarter', 'month')).toBe(false);
    expect(countsIn('quarter', 'year')).toBe(true);
    expect(countsIn('year', 'quarter')).toBe(false);
  });
});

describe('areaScores', () => {
  const happiness = metric({ id: 1 });
  const stress = metric({ id: 2, direction: 'lower', scoreWeight: 3 });
  const sleep = metric({ id: 3, frequency: 'day', type: 'boolean', minValue: 0, maxValue: 1 });
  const overall = metric({ id: 4, frequency: 'year' });

  it('weighs each metric’s average in the period, leaving out what has no value', () => {
    const scores = areaScores([happiness, stress], [
      value(1, '2026-01', 5), value(2, '2026-01', 1),
      value(1, '2026-02', 3), value(2, '2026-02', null, true),
      value(2, '2026-03', 5),
    ], 'month');
    expect(scores.get('2026-01')).toBe(10);
    expect(scores.get('2026-02')).toBe(5);
    expect(scores.get('2026-03')).toBe(0);
  });

  it('averages a daily metric in its month, and a yearly one only in its year', () => {
    const values = [value(3, '2026-01-01', 1), value(3, '2026-01-02', 0), value(3, '2026-02-01', 1), value(4, '2026', 5), value(1, '2026-01', 1)];
    const months = areaScores([sleep, overall, happiness], values, 'month');
    expect(months.get('2026-01')).toBe(2.5);
    expect(months.get('2026-02')).toBe(10);
    const quarters = areaScores([sleep, overall, happiness], values, 'quarter');
    expect(quarters.get('2026-Q1')).toBeCloseTo(((((1 + 0 + 1) / 3) * 10) + 0) / 2);
    const years = areaScores([sleep, overall, happiness], values, 'year');
    expect(years.get('2026')).toBeCloseTo(((((1 + 0 + 1) / 3) * 10) + 10 + 0) / 3);
  });
});

describe('lifeScoreBoard', () => {
  const work = area({ id: 1, name: 'Work', scoreWeight: 2 });
  const health = area({ id: 2, name: 'Health' });
  const archived = area({ id: 3, name: 'Old', archived: true });
  const unscored = area({ id: 4, name: 'Notes' });
  const metrics = [
    metric({ id: 1, areaId: 1 }),
    metric({ id: 2, areaId: 2 }),
    metric({ id: 3, areaId: 3 }),
    metric({ id: 4, areaId: 4, type: 'text' }),
  ];

  it('weighs the areas’ scores into the life score, from the first period with a score to the current one', () => {
    const board = lifeScoreBoard([work, health, archived, unscored], metrics, valuesMap([
      value(1, '2026-09', 5), value(2, '2026-09', 1), value(2, '2026-10', 3), value(3, '2026-10', 1), value(1, '2027-01', 5),
    ]), 'month', '2026-12-06');
    expect(board.areas.map((row) => row.area.name)).toEqual(['Work', 'Health']);
    expect(board.periods).toEqual(['2026-09', '2026-10', '2026-11', '2026-12']);
    expect(board.life.get('2026-09')).toBeCloseTo(20 / 3);
    expect(board.life.get('2026-10')).toBe(5);
    expect(board.life.has('2026-11')).toBe(false);
    expect(board.areas[0]!.scores.has('2027-01')).toBe(false);
    expect(latestPeriods(board, 2)).toEqual(['2026-11', '2026-12']);
  });

  it('has no period without a score, and leaves out an area weighing 0', () => {
    const board = lifeScoreBoard([area({ id: 1, scoreWeight: 0 })], metrics, valuesMap([value(1, '2026-09', 5)]), 'year', '2026-12-06');
    expect(board).toMatchObject({ periods: [], areas: [] });
    expect(periodBefore('quarter', '2026-Q1')).toBe('2025-Q4');
  });
});
