import { describe, expect, it } from 'vitest';

import type { LifeValue } from '../../services/api';
import { EMPTY_STATS, type StatsData } from '../Stats/emptyStats';
import { area, metric } from './life.test-helpers';
import {
  bestFit, correlate, FEWEST_PAIRS, isCorrelated, journalFirstDay, journalSeries, metricSeries, pairedValues, pairKey, pearson, peopleSeries, shiftedSeries, strengthOf,
  strongestLinks,
  type CorrelationSeries,
} from './lifeCorrelations';
import { lifeCellKey } from './lifeValues';

const value = (metricId: number, period: string, number: number | null, notApplicable = false): LifeValue =>
  ({ metricId, period, value: number, text: null, notApplicable, counted: false });
const valuesMap = (values: LifeValue[]) => new Map(values.map((each) => [lifeCellKey(each.metricId, each.period), each]));
const months = (count: number) => Array.from({ length: count }, (_, index) => `2025-${String(index + 1).padStart(2, '0')}`);
const seriesOf = (key: string, entries: [string, number][], source: CorrelationSeries['source'] = 'metric'): CorrelationSeries =>
  ({ key, source, name: key, areaId: source === 'metric' ? 1 : null, direction: 'neutral', values: new Map(entries) });
const stats = (overrides: Partial<StatsData>): StatsData => ({ ...EMPTY_STATS, topWords: { words: [] }, ...overrides } as StatsData);

describe('pearson', () => {
  it('reads 1 for values rising together, -1 for one falling as the other rises, and something between otherwise', () => {
    const rising = [1, 2, 3, 4, 5, 6].map((x) => ({ x, y: 2 * x + 1 }));
    expect(pearson(rising)).toEqual({ r: 1, count: 6 });
    expect(pearson(rising.map(({ x, y }) => ({ x, y: -y })))?.r).toBeCloseTo(-1);
    expect(pearson([{ x: 1, y: 2 }, { x: 2, y: 1 }, { x: 3, y: 4 }, { x: 4, y: 3 }, { x: 5, y: 6 }, { x: 6, y: 5 }])?.r).toBeCloseTo(0.829, 3);
  });

  it('needs six pairs and two series that change', () => {
    expect(pearson([1, 2, 3, 4, 5].map((x) => ({ x, y: x })))).toBeNull();
    expect(FEWEST_PAIRS).toBe(6);
    expect(pearson([1, 2, 3, 4, 5, 6].map((x) => ({ x, y: 3 })))).toBeNull();
    expect(pearson([1, 2, 3, 4, 5, 6].map((y) => ({ x: 3, y })))).toBeNull();
  });

  it('says how strong a correlation is either way', () => {
    expect([0.05, -0.2, 0.3, -0.49, 0.5, -0.9].map(strengthOf)).toEqual(['none', 'weak', 'moderate', 'moderate', 'strong', 'strong']);
  });

  it('draws the closest straight line, none when every x is the same', () => {
    expect(bestFit([{ x: 0, y: 1 }, { x: 1, y: 3 }, { x: 2, y: 5 }])).toEqual({ slope: 2, intercept: 1 });
    expect(bestFit([{ x: 1, y: 1 }, { x: 1, y: 2 }])).toBeNull();
    expect(bestFit([{ x: 1, y: 1 }])).toBeNull();
  });
});

describe('metric series', () => {
  const health = area();
  const work = area({ id: 2, name: 'Work', position: 1 });

  it('averages a metric in each period, a daily one in its month, leaving out not applicable and empty values', () => {
    const sleep = metric({ id: 7, name: 'Sleep', type: 'number', frequency: 'day', minValue: 0, maxValue: 12 });
    const happiness = metric({ id: 6, position: 1 });
    const values = valuesMap([
      value(7, '2025-01-01', 6), value(7, '2025-01-02', 8), value(7, '2025-01-03', null), value(7, '2025-02-01', 7, true),
      value(6, '2025-01', 4), value(6, '2025-02', 3),
    ]);
    const series = metricSeries([health], [happiness, sleep], values, 'month');
    expect(series.map((each) => each.key)).toEqual(['metric:7', 'metric:6']);
    expect([...series[0]!.values]).toEqual([['2025-01', 7]]);
    expect([...series[1]!.values]).toEqual([['2025-01', 4], ['2025-02', 3]]);
    expect(metricSeries([health], [happiness], values, 'year').map((each) => [...each.values])).toEqual([[['2025', 3.5]]]);
  });

  it('compares metrics holding numbers of tracked areas, as often or more often than the span', () => {
    expect(isCorrelated(metric(), 'month')).toBe(true);
    expect(isCorrelated(metric({ frequency: 'year' }), 'month')).toBe(false);
    expect(isCorrelated(metric({ frequency: 'year' }), 'year')).toBe(true);
    expect(isCorrelated(metric({ type: 'choice' }), 'month')).toBe(false);
    expect(isCorrelated(metric({ type: 'text' }), 'month')).toBe(false);
    expect(isCorrelated(metric({ archived: true }), 'month')).toBe(false);
    expect(isCorrelated(metric({ rollupOf: { metricId: 2, rollup: 'average' } }), 'month')).toBe(false);
    const values = valuesMap([value(6, '2025-01', 4), value(9, '2025-01', 2)]);
    const stress = metric({ id: 9, areaId: 2, name: 'Stress' });
    expect(metricSeries([work, health], [metric(), stress], values, 'month').map((each) => each.key)).toEqual(['metric:9', 'metric:6']);
    expect(metricSeries([health, { ...work, archived: true }], [metric(), stress], values, 'month').map((each) => each.key)).toEqual(['metric:6']);
    expect(metricSeries([health], [metric()], new Map(), 'month')).toEqual([]);
  });
});

describe('journal series', () => {
  it('weighs each month’s mood by its entries, counts days written and words from the first period, and the most used tags', () => {
    const journal = stats({
      thoughtsPerDay: { '2025-01-05': 2, '2025-01-09': 1, '2025-03-02': 1 },
      wordsPerDay: { '2025-01-05': 300, '2025-01-09': 100, '2025-03-02': 50 },
      thoughtsPerTag: { work: 3, rest: 1, family: 3 },
      tagsPerMonth: { '2025-01': { work: 2, family: 1 }, '2025-03': { work: 1, family: 2, rest: 1 } },
      moods: { ...EMPTY_STATS.moods, months: [{ month: '2025-01', average: 4, entries: 3 }, { month: '2025-03', average: 2, entries: 1 }] },
    });
    const byKey = new Map(journalSeries(journal, 'month', '2025-04-10').map((each) => [each.key, [...each.values]]));
    expect([...byKey.keys()]).toEqual(['mood', 'writingDays', 'words', 'tag:family', 'tag:work', 'tag:rest']);
    expect(byKey.get('mood')).toEqual([['2025-01', 4], ['2025-03', 2]]);
    expect(byKey.get('writingDays')).toEqual([['2025-01', 2], ['2025-02', 0], ['2025-03', 1], ['2025-04', 0]]);
    expect(byKey.get('words')).toEqual([['2025-01', 400], ['2025-02', 0], ['2025-03', 50], ['2025-04', 0]]);
    expect(byKey.get('tag:family')).toEqual([['2025-01', 1], ['2025-02', 0], ['2025-03', 2], ['2025-04', 0]]);
    const quarters = new Map(journalSeries(journal, 'quarter', '2025-04-10').map((each) => [each.key, [...each.values]]));
    expect(quarters.get('mood')).toEqual([['2025-Q1', 3.5]]);
    expect(quarters.get('writingDays')).toEqual([['2025-Q1', 3], ['2025-Q2', 0]]);
  });

  it('counts the entries mentioning each of the most mentioned people from the journal’s first period, zero in the others', () => {
    const journal = stats({ thoughtsPerDay: { '2025-01-05': 1, '2025-03-02': 1 } });
    expect(journalFirstDay(journal)).toBe('2025-01-05');
    const [iris] = peopleSeries([{ personId: 4, name: 'Iris', months: [{ month: '2025-03', entries: 2 }] }], journalFirstDay(journal), 'month', '2025-04-10');
    expect(iris).toMatchObject({ key: 'person:4', source: 'person', name: 'Iris', areaId: null, direction: 'neutral' });
    expect([...iris!.values]).toEqual([['2025-01', 0], ['2025-02', 0], ['2025-03', 2], ['2025-04', 0]]);
    expect(peopleSeries([{ personId: 4, name: 'Iris', months: [] }], null, 'month', '2025-04-10')).toEqual([]);
    expect(journalFirstDay(stats({}))).toBeNull();
  });

  it('has nothing without an entry, and no mood without one recorded', () => {
    expect(journalSeries(stats({}), 'month', '2025-04-10')).toEqual([]);
    expect(journalSeries(stats({ thoughtsPerDay: { '2025-04-01': 1 } }), 'month', '2025-04-10').map((each) => each.key)).toEqual(['writingDays', 'words']);
  });
});

describe('links', () => {
  const periods = months(8);
  const happiness = seriesOf('metric:1', periods.map((period, index) => [period, index]));
  const stress = seriesOf('metric:2', periods.map((period, index) => [period, [9, 8, 6, 6, 5, 3, 2, 2][index]!]));
  const sleep = seriesOf('metric:3', periods.map((period, index) => [period, index % 3]));
  const days = seriesOf('writingDays', periods.map((period, index) => [period, [1, 0, 3, 2, 5, 4, 7, 6][index]!]), 'writingDays');
  const words = seriesOf('words', periods.map((period, index) => [period, [0, 300, 100, 200, 500, 400, 600, 800][index]!]), 'words');

  it('pairs the periods both series have, in order', () => {
    const short = seriesOf('metric:4', [['2025-03', 9], ['2025-01', 7], ['2024-12', 1]]);
    expect(pairedValues(short, happiness)).toEqual([{ period: '2025-01', x: 7, y: 0 }, { period: '2025-03', x: 9, y: 2 }]);
    expect(correlate(short, happiness)).toBeNull();
    expect(pairKey(stress, happiness)).toBe(pairKey(happiness, stress));
  });

  it('lists the strongest links first, from 0.3 either way, without writing days against words', () => {
    const links = strongestLinks([happiness, stress, sleep, days, words], 10);
    expect(links.map((link) => `${link.x.key}~${link.y.key}`)).toEqual([
      'metric:1~metric:2', 'metric:2~writingDays', 'metric:1~words', 'metric:1~writingDays', 'metric:2~words',
    ]);
    expect(links[0]!.r).toBeCloseTo(-0.982, 3);
    expect(links[2]!.r).toBeCloseTo(0.907, 3);
    expect(links.every((link) => Math.abs(link.r) >= 0.3 && link.count === 8)).toBe(true);
    expect(strongestLinks([happiness, stress, sleep, days, words], 2)).toHaveLength(2);
  });

  it('compares each period with a later one, both ways round, with a lag', () => {
    const x = seriesOf('metric:5', [3, 1, 4, 1, 5, 9, 2, 6].map((number, index) => [`2025-0${index + 1}`, number]));
    // The same values a month later
    const y = seriesOf('metric:6', [3, 1, 4, 1, 5, 9, 2, 6].map((number, index) => [`2025-0${index + 2}`, number]));
    expect([...shiftedSeries(y, 'month', -1).values.keys()].slice(0, 2)).toEqual(['2025-01', '2025-02']);
    expect(shiftedSeries(y, 'month', 0)).toBe(y);
    expect([...shiftedSeries(seriesOf('metric:7', [['2025-Q4', 1]]), 'quarter', 1).values.keys()]).toEqual(['2026-Q1']);
    expect(correlate(x, y)?.r).toBeCloseTo(-0.181, 3);
    expect(strongestLinks([x, y], 10)).toEqual([]);
    const later = strongestLinks([x, y], 10, 1, 'month');
    expect(later.map((link) => [link.x.key, link.y.key, link.lag, link.count])).toEqual([['metric:5', 'metric:6', 1, 8]]);
    expect(later[0]!.r).toBeCloseTo(1);
    expect(pairKey(x, y, 1)).toBe('metric:5>metric:6');
    expect(pairKey(y, x, 1)).not.toBe(pairKey(x, y, 1));
  });
});
