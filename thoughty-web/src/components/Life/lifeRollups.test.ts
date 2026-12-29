import { describe, expect, it } from 'vitest';

import type { LifeValue } from '../../services/api';
import { evaluateFormula, seriesOf, withCalculatedValues } from './lifeFormulaEval';
import { parseFormula } from './lifeFormula';
import { readFormula } from './lifeFormulaCheck';
import { metricDraft, metricFields } from './lifeMetricDraft';
import { canRollUp, rolledUp, rollupMetrics, rollupValues } from './lifeRollups';
import { lifeSources, logFeedSummary, logSourceOf } from './lifeSources';
import { lifeCellKey } from './lifeValues';
import { area, metric, t } from './life.test-helpers';

const value = (metricId: number, period: string, amount: number | null, notApplicable = false): LifeValue =>
  ({ metricId, period, value: amount, text: null, notApplicable, counted: false });
const named = (each: { name: string }, rollup: string, into: string) => `${each.name} ${rollup} ${into}`;

describe('roll-ups', () => {
  it('rolls values up by their average, sum, lowest, highest, latest or count, a count of nothing being zero', () => {
    expect(rolledUp('average', [2, 4])).toBe(3);
    expect(rolledUp('sum', [2, 4])).toBe(6);
    expect(rolledUp('min', [2, 4])).toBe(2);
    expect(rolledUp('max', [2, 4])).toBe(4);
    expect(rolledUp('last', [2, 4])).toBe(4);
    expect(rolledUp('count', [])).toBe(0);
    expect(rolledUp('sum', [])).toBeNull();
  });

  it('rolls up daily and weekly metrics holding numbers only', () => {
    expect(canRollUp({ type: 'rating', frequency: 'day' })).toBe(true);
    expect(canRollUp({ type: 'formula', frequency: 'week' })).toBe(true);
    expect(canRollUp({ type: 'number', frequency: 'month' })).toBe(false);
    expect(canRollUp({ type: 'choice', frequency: 'day' })).toBe(false);
  });

  it('shows each roll-up as a monthly and a yearly metric of its own, read the way its values read', () => {
    const mood = metric({ id: 5, frequency: 'day', rollup: 'average', scaleId: 2 });
    const sleep = metric({ id: 6, type: 'duration', frequency: 'week', unit: 'hours', minValue: 0, maxValue: 24, labels: [], rollup: 'sum' });
    const walked = metric({ id: 7, type: 'boolean', frequency: 'day', minValue: 0, maxValue: 1, labels: [], rollup: 'max' });
    const shared = metric({ id: 8, type: 'boolean', frequency: 'day', minValue: 0, maxValue: 1, labels: [], rollup: 'average' });
    const spent = metric({ id: 9, type: 'log', frequency: 'day', minValue: null, maxValue: null, labels: [], unit: '€', rollup: 'count' });
    const archived = metric({ id: 10, frequency: 'day', rollup: 'sum', archived: true });
    const rollups = rollupMetrics([mood, sleep, walked, shared, spent, archived, metric({ id: 11 })], named);

    expect(rollups.map((each) => [each.id, each.name, each.frequency, each.type, each.unit, each.minValue, each.direction])).toEqual([
      [-10, 'Happiness average month', 'month', 'rating', null, 1, 'higher'],
      [-11, 'Happiness average year', 'year', 'rating', null, 1, 'higher'],
      [-12, 'Happiness sum month', 'month', 'duration', 'hours', null, 'higher'],
      [-13, 'Happiness sum year', 'year', 'duration', 'hours', null, 'higher'],
      [-14, 'Happiness max month', 'month', 'boolean', null, 0, 'higher'],
      [-15, 'Happiness max year', 'year', 'boolean', null, 0, 'higher'],
      [-16, 'Happiness average month', 'month', 'number', null, null, 'higher'],
      [-17, 'Happiness average year', 'year', 'number', null, null, 'higher'],
      [-18, 'Happiness count month', 'month', 'number', null, null, 'neutral'],
      [-19, 'Happiness count year', 'year', 'number', null, null, 'neutral'],
    ]);
    expect(rollups[0]).toMatchObject({ rollupOf: { metricId: 5, rollup: 'average' }, rollup: null, checkIn: false, scaleId: 2 });
    expect(rollupMetrics([metric({ id: 12, type: 'number', frequency: 'day', unit: 'km', rollup: 'min' })], named)[0]).toMatchObject({ type: 'number', unit: 'km' });
  });

  it('works a roll-up’s values out per month and year, a week counted in the month of its fourth day, gaps left out', () => {
    const steps = metric({ id: 5, type: 'number', frequency: 'week', minValue: null, maxValue: null, labels: [], rollup: 'sum' });
    const rollups = rollupMetrics([steps], named);
    // The week of 27 April 2026 has its fourth day on 30 April, that of 29 December 2025 on 1 January
    const values = [value(5, '2025-12-29', 2), value(5, '2026-04-06', 10), value(5, '2026-04-27', 5), value(5, '2026-05-04', 1), value(5, '2026-05-11', null, true), value(1, '2026-05', 3)];
    expect(rollupValues(rollups, [steps], values).map((each) => [each.metricId, each.period, each.value, each.calculated])).toEqual([
      [-10, '2026-01', 2, true],
      [-10, '2026-04', 15, true],
      [-10, '2026-05', 1, true],
      [-11, '2026', 18, true],
    ]);
    expect(rollupValues([], [steps], values)).toEqual([]);
    expect(rollupValues([{ ...rollups[0]!, rollupOf: { metricId: 99, rollup: 'sum' } }], [steps], values)).toEqual([]);
  });

  it('lets a formula read a metric tracked more often bare when it rolls up', () => {
    const steps = metric({ id: 5, type: 'number', frequency: 'day', minValue: null, maxValue: null, labels: [], rollup: 'average' });
    const plain = metric({ id: 6, type: 'number', frequency: 'day', minValue: null, maxValue: null, labels: [] });
    expect(readFormula('[Happiness] / 2', [steps], null, 'month')).toHaveProperty('formula');
    expect(readFormula('{6} / 2', [plain], null, 'month')).toEqual({ problem: expect.objectContaining({ key: 'lifeFormulaTooOften' }) });
    const node = parseFormula('{5} * 2', [steps]);
    const series = seriesOf([steps], [value(5, '2026-03-02', 4), value(5, '2026-03-03', 6), value(5, '2026-04-01', 1)]);
    expect([...evaluateFormula(node, 'month', series, '2026-06')]).toEqual([['2026-03', 10], ['2026-04', 2]]);
  });
});

describe('what an area reads in other areas', () => {
  const finances = area({ id: 2, name: 'Finances', startsOn: '2026-04-01' });
  const income = metric({ id: 20, areaId: 2, name: 'Income', type: 'number', minValue: null, maxValue: null, labels: [] });
  const doubled = metric({ id: 21, areaId: 2, name: 'Doubled', type: 'formula', minValue: null, maxValue: null, labels: [], formula: '{20} * 2' });
  const own = metric({ id: 1, name: 'Share', type: 'formula', minValue: null, maxValue: null, labels: [], formula: '{21} / 10' });
  const unrelated = metric({ id: 22, areaId: 2, name: 'Other', type: 'formula', minValue: null, maxValue: null, labels: [], formula: '{20} + 1' });
  const log = {
    id: 40, areaId: 2, name: 'Trips', icon: null, position: 0, archived: false, itemCount: 0,
    fields: [
      { id: 41, logId: 40, name: 'Cost', type: 'money' as const, minValue: null, maxValue: null, unit: '€', labels: [], position: 0 },
      { id: 42, logId: 40, name: 'Category', type: 'choice' as const, minValue: null, maxValue: null, unit: null, labels: [{ value: 1, label: 'Leisure' }, { value: 2, label: 'Work' }], position: 1 },
    ],
  };

  it('names other areas’ metrics and logs after their area, the area’s own first', () => {
    const sources = lifeSources(1, [own], { metrics: [own, income, doubled], logs: [log, { ...log, id: 41, areaId: 1, name: 'Walks', fields: [] }] }, [area(), finances]);
    expect(sources.metrics.map((each) => each.name)).toEqual(['Share', 'Finances › Income', 'Finances › Doubled']);
    expect(sources.logs.map((each) => each.label)).toEqual(['Walks', 'Finances › Trips']);
    expect(lifeSources(1, [own], undefined).metrics).toEqual([own]);
    expect(lifeSources(1, [], { metrics: [income], logs: [] }).metrics[0]!.name).toBe('? › Income');

    expect(logSourceOf(metric({ type: 'log', logId: 40, logFieldId: 41 }), sources)).toEqual({ log: 'Finances › Trips', field: 'Cost' });
    expect(logSourceOf(metric({ type: 'log', logId: 40, logFieldId: null }), sources)).toEqual({ log: 'Finances › Trips', field: null });
    const filtered = logSourceOf(metric({ type: 'log', logId: 40, logFieldId: 41, logFilterFieldId: 42, logFilterValue: 2 }), sources);
    expect(filtered).toEqual({ log: 'Finances › Trips', field: 'Cost', filter: { field: 'Category', value: 'Work' } });
    expect(logFeedSummary(filtered!, t)).toBe('From Finances › Trips: sum of Cost (Category: Work)');
    expect(logSourceOf(metric({ type: 'log', logId: 99 }), sources)).toBeNull();
    expect(logSourceOf(metric(), sources)).toBeNull();
  });

  it('works out the area’s formulas through another area’s, shown within that area’s dates, and none it does not read', () => {
    const values = new Map([value(20, '2026-03', 100), value(20, '2026-04', 50)].map((each) => [lifeCellKey(each.metricId, each.period), each]));
    const shown = withCalculatedValues(area(), [own, income, doubled, unrelated], values, '2026-06-15', new Map([[2, finances]]));
    expect([...shown.values()].filter((each) => each.calculated).map((each) => [each.metricId, each.period, each.value])).toEqual([
      [21, '2026-04', 100],
      [1, '2026-03', 20],
      [1, '2026-04', 10],
    ]);
    expect(withCalculatedValues(area(), [income], values, '2026-06-15')).toBe(values);
  });

  it('drafts a log metric with its log and field, and asks for the log', () => {
    const fields = { ...metricFields(undefined, []), name: 'Travels', type: 'log' as const, frequency: 'year' as const };
    expect(metricDraft(fields)).toEqual({ problem: { field: 'log', key: 'lifeLogFeedRequired' } });
    expect(metricDraft({ ...fields, logId: '40', logFieldId: '41', unit: ' € ' })).toEqual({ draft: expect.objectContaining({ type: 'log', logId: 40, logFieldId: 41, unit: '€', checkIn: false }) });
    expect(metricDraft({ ...fields, logId: '40' })).toEqual({ draft: expect.objectContaining({ logId: 40, logFieldId: null }) });
    const fed = metricFields(metric({ type: 'log', logId: 40, logFieldId: 41, unit: '€', frequency: 'day', rollup: 'sum' }), []);
    expect(fed).toMatchObject({ logId: '40', logFieldId: '41', unit: '€', rollup: 'sum' });
    expect(metricDraft(fed)).toEqual({ draft: expect.objectContaining({ rollup: 'sum', logId: 40 }) });
    expect(metricDraft({ ...fed, rollup: '' })).toEqual({ draft: expect.objectContaining({ rollup: null }) });
  });
});
