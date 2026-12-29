import { describe, expect, it } from 'vitest';

import type { LifeValue } from '../../services/api';
import { setLifeYearStartMonth } from '../../utils/lifeYearStart';
import { area, metric, t } from './life.test-helpers';
import { lifeScoreBoard } from './lifeAreaScores';
import { lifeWords } from './lifeCells';
import { metricChart } from './lifeCharts';
import { latestRecord, ordinalText, recordText } from './lifeRecords';
import { canMoveAverage, metricHeat, metricPie, scoresChart, scoresHeat, scoresPie, scoresStackedChart, spanPeriodText, wheelData, withMovingAverage } from './lifeScoreCharts';
import { lifeMetricStats } from './lifeStats';
import { lifeCellKey } from './lifeValues';
import { getTranslation } from '../../utils/translations';

const value = (metricId: number, period: string, number: number | null): LifeValue => ({ metricId, period, value: number, text: null, notApplicable: false, counted: false });
const mapOf = (values: LifeValue[]) => new Map(values.map((each) => [lifeCellKey(each.metricId, each.period), each]));
const words = lifeWords(t);

const work = area({ id: 1, name: 'Work' });
const health = area({ id: 2, name: 'Health' });
const friends = area({ id: 3, name: 'Friends' });
const metrics = [metric({ id: 1, areaId: 1 }), metric({ id: 2, areaId: 2 }), metric({ id: 3, areaId: 3 })];
const values = mapOf([
  value(1, '2025-12', 3), value(2, '2025-12', 5), value(3, '2025-12', 1),
  value(1, '2026-01', 5), value(2, '2026-01', 4),
]);
const board = lifeScoreBoard([work, health, friends], metrics, values, 'month', '2026-01-20');

describe('score charts', () => {
  it('draws the life score first, then each area’s, out of 10', () => {
    const chart = scoresChart(board, board.periods, 'Scores month by month', 'en', t);
    expect(chart.series.map((line) => line.name)).toEqual(['Life score', 'Work', 'Health', 'Friends']);
    expect(chart.series[1]!.values).toEqual([5, 10]);
    expect(chart.series[3]!.values).toEqual([0, null]);
    expect(chart.periods).toEqual(['Dec 2025', 'Jan 2026']);
    expect(chart.format(7.25)).toBe('7.3 out of 10');
    expect(chart.ticks).toEqual([{ index: 0, label: '2025' }, { index: 1, label: '2026' }]);
    const years = lifeScoreBoard([work, health, friends], metrics, values, 'year', '2026-01-20');
    expect(scoresChart(years, years.periods, 'Scores year by year', 'en', t).ticks).toEqual([{ index: 0, label: '2025' }, { index: 1, label: '2026' }]);
  });

  it('colours the scores in a heatmap, the life score first, an empty cell without a score', () => {
    const heat = scoresHeat(board, board.periods, 'Scores month by month', 'en', t);
    expect(heat.columns.map((column) => column.full)).toEqual(['December 2025', 'January 2026']);
    expect(heat.rows.map((row) => row.name)).toEqual(['Life score', 'Work', 'Health', 'Friends']);
    expect(heat.rows[1]!.cells[1]).toEqual({ text: '10.0', heat: { tone: 'good', level: 4 } });
    expect(heat.rows[3]!.cells[1]).toEqual({ text: null, heat: null });
    expect(spanPeriodText('quarter', '2026-Q1', 'en', t)).toBe('Quarter 1 2026');
  });

  it('turns a period’s scores into the wheel of life, beside the period compared', () => {
    const wheel = wheelData(board, '2026-01', '2025-12', 'en', t);
    expect(wheel.axes.map((axis) => axis.name)).toEqual(['Work', 'Health', 'Friends']);
    expect(wheel.rings.map((ring) => ring.name)).toEqual(['January 2026', 'December 2025']);
    expect(wheel.rings[0]!.values).toEqual([10, 7.5, null]);
    expect(wheel.short(2.5)).toBe('2.5');
    expect(wheelData(board, '2026-01', null, 'en', t).rings).toHaveLength(1);
  });

  it('builds stacked bar data per area and pie data for scores and metrics', () => {
    const stacked = scoresStackedChart(board, board.periods, 'Scores month by month', 'en', t);
    expect(stacked.series.map((line) => line.name)).toEqual(['Work', 'Health', 'Friends']);
    expect(stacked.scale).toEqual({ low: 0, high: 20 });

    const pie = scoresPie(board, '2026-01', 'Scores month by month', 'en', t)!;
    expect(pie.subtitle).toBe('January 2026');
    expect(pie.slices.map((slice) => [slice.name, slice.value])).toEqual([['Work', 10], ['Health', 7.5]]);
    expect(pie.total).toBe(17.5);
    expect(pie.formatShare(10 / 17.5)).toBe('57%');

    const happiness = metric({ id: 1, labels: [] });
    const series = lifeMetricStats(work, happiness, [happiness], mapOf([
      value(1, '2025-11', 5), value(1, '2025-12', 5), value(1, '2026-01', 4),
    ]), '2026-02-01').current;
    const mPie = metricPie(series, words, 'en', t)!;
    expect(mPie.slices.map((slice) => [slice.name, slice.value])).toEqual([['5', 2], ['4', 1]]);

    const amount = metric({ id: 9, type: 'number', frequency: 'month', unit: '€', labels: [] });
    const numSeries = lifeMetricStats(work, amount, [amount], mapOf([
      value(9, '2025-12', 100), value(9, '2026-01', 300),
    ]), '2026-02-01').current;
    const nPie = metricPie(numSeries, words, 'en', t)!;
    expect(nPie.slices.map((slice) => [slice.name, slice.value])).toEqual([['2025', 100], ['2026', 300]]);
  });
});

describe('metric heatmaps, moving averages and records', () => {
  const happiness = metric({ id: 1, labels: [] });
  const series = lifeMetricStats(work, happiness, [happiness], mapOf([
    value(1, '2025-11', 2), value(1, '2025-12', 3), value(1, '2026-01', 5), value(1, '2026-02', 4),
  ]), '2026-03-02').current;

  it('lays a monthly metric out by year and month, coloured as the grids are', () => {
    const heat = metricHeat(series, words, 'en', t)!;
    expect(heat.columns).toHaveLength(12);
    expect(heat.rows.map((row) => row.name)).toEqual(['2025', '2026']);
    expect(heat.rows[1]!.cells[0]).toEqual({ text: '5', heat: { tone: 'good', level: 4 } });
    expect(heat.rows[0]!.cells[0]).toEqual({ text: null, heat: null });
    const daily = metric({ id: 4, frequency: 'day', labels: [] });
    const days = metricHeat(lifeMetricStats(work, daily, [daily], mapOf([value(4, '2026-01-01', 4), value(4, '2026-01-02', 5)]), '2026-01-03').current, words, 'en', t)!;
    expect(days.rows[0]!.cells[0]!.text).toBe('4.5');
    const quarterly = metric({ id: 5, frequency: 'quarter', labels: [] });
    expect(metricHeat(lifeMetricStats(work, quarterly, [quarterly], mapOf([value(5, '2026-Q2', 3)]), '2026-08-01').current, words, 'en', t)!.columns.map((column) => column.label))
      .toEqual(['Q1', 'Q2', 'Q3', 'Q4']);
    const yearly = metric({ id: 6, frequency: 'year' });
    expect(metricHeat(lifeMetricStats(work, yearly, [yearly], mapOf([value(6, '2025', 3)]), '2026-08-01').current, words, 'en', t)).toBeNull();

    setLifeYearStartMonth(4);
    try {
      const fiscal = metricHeat(series, words, 'en', t)!;
      expect(fiscal.columns[0]?.key).toBe('04');
      expect(fiscal.columns[9]?.key).toBe('01');
      expect(fiscal.rows.map((row) => row.name)).toEqual(['2025–2026']);
      expect(fiscal.rows[0]!.cells[9]?.text).toBe('5');
    } finally {
      setLifeYearStartMonth(1);
    }
  });

  it('adds a moving average over the last periods, none before the window is full', () => {
    const chart = withMovingAverage(metricChart(series, words, 'en', t)!, 3, t);
    expect(chart.series.at(-1)).toEqual({ key: 'moving', name: 'Moving average (3 periods)', values: [null, null, 10 / 3, 4] });
    expect(canMoveAverage(happiness)).toBe(true);
    expect(canMoveAverage(metric({ frequency: 'year' }))).toBe(false);
  });

  it('ranks the latest period among the metric’s, as a record in words', () => {
    const record = latestRecord(series)!;
    expect(record).toEqual({ period: '2026-02', value: 4, rank: 2, count: 4 });
    expect(recordText(happiness, record, 'en', t)).toBe('February 2026: your 2nd best month of 4');
    expect(recordText(happiness, { ...record, rank: 1 }, 'en', t)).toBe('February 2026: your best month of 4');
    expect(ordinalText(3, 'en', t)).toBe('3rd');
    expect(ordinalText(11, 'en', t)).toBe('11th');
    expect(ordinalText(1, 'fr', (key, params) => getTranslation('fr', key, params))).toBe('1er');
    expect(ordinalText(2, 'fr', (key, params) => getTranslation('fr', key, params))).toBe('2e');
    expect(ordinalText(2, 'es', (key, params) => getTranslation('es', key, params))).toBe('2.º');
    const lower = metric({ id: 1, direction: 'lower', labels: [] });
    expect(latestRecord(lifeMetricStats(work, lower, [lower], mapOf([value(1, '2025-12', 3), value(1, '2026-01', 5), value(1, '2026-02', 1)]), '2026-03-02').current))
      .toMatchObject({ rank: 1, count: 3 });
    expect(latestRecord(lifeMetricStats(work, metric({ id: 1, frequency: 'day' }), [], mapOf([]), '2026-03-02').current)).toBeNull();
    expect(latestRecord(lifeMetricStats(work, happiness, [happiness], mapOf([value(1, '2026-01', 5)]), '2026-03-02').current)).toBeNull();
  });
});
