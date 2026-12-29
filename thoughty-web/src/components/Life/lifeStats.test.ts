import { describe, expect, it } from 'vitest';

import type { LifeValue } from '../../services/api';
import { area, metric } from './life.test-helpers';
import { heatClass, heatOf, heatScaleOf } from './lifeHeat';
import { monthOfPeriod, periodOfDay, periodsFrom, shiftPeriod, yearOfPeriod } from './lifeSequence';
import { hasAverage, hasScores, hasShares, lifeMetricStats, sameScale } from './lifeStats';
import { lifeCellKey } from './lifeValues';

const value = (metricId: number, period: string, number: number | null, notApplicable = false): LifeValue => ({ metricId, period, value: number, text: null, notApplicable, counted: false });
const mapOf = (values: LifeValue[]) => new Map(values.map((each) => [lifeCellKey(each.metricId, each.period), each]));

describe('lifeSequence', () => {
  it('finds the period of a day at every frequency', () => {
    expect(['day', 'week', 'month', 'quarter', 'year'].map((frequency) => periodOfDay(frequency as never, '2026-03-05'))).toEqual(
      ['2026-03-05', '2026-03-02', '2026-03', '2026-Q1', '2026'],
    );
  });

  it('moves between periods across years, both ways', () => {
    expect(shiftPeriod('day', '2025-12-31')).toBe('2026-01-01');
    expect(shiftPeriod('week', '2025-12-29')).toBe('2026-01-05');
    expect(shiftPeriod('month', '2026-01', -1)).toBe('2025-12');
    expect(shiftPeriod('quarter', '2025-Q4')).toBe('2026-Q1');
    expect(shiftPeriod('quarter', '2026-Q1', -1)).toBe('2025-Q4');
    expect(shiftPeriod('year', '2026', 2)).toBe('2028');
    expect(periodsFrom('month', '2025-11', '2026-02')).toEqual(['2025-11', '2025-12', '2026-01', '2026-02']);
    expect(periodsFrom('month', '2026-02', '2026-01')).toEqual([]);
  });

  it('counts a week in its ISO year and month, by its Thursday', () => {
    expect(yearOfPeriod('week', '2025-12-29')).toBe(2026);
    expect(yearOfPeriod('month', '2025-12')).toBe(2025);
    expect(monthOfPeriod('week', '2026-03-30')).toBe('2026-04');
    expect(monthOfPeriod('day', '2026-03-30')).toBe('2026-03');
  });
});

describe('lifeMetricStats', () => {
  const today = '2026-06-15';
  const happiness = metric({ id: 1 });

  it('leaves no data and not applicable out of the averages, and counts what is missing up to last period', () => {
    const values = mapOf([value(1, '2026-01', 4), value(1, '2026-02', 2), value(1, '2026-03', null, true), value(1, '2026-05', 5), value(1, '2026-06', 3)]);
    const { current, earlier } = lifeMetricStats(area(), happiness, [happiness], values, today);

    expect(earlier).toEqual([]);
    expect(current.allTime).toMatchObject({ count: 4, notApplicable: 1, missing: 1, average: 3.5, lowest: { value: 2, period: '2026-02' }, highest: { value: 5, period: '2026-05' } });
    expect([...current.allTime.shares.entries()].sort()).toEqual([[2, 1], [3, 1], [4, 1], [5, 1]]);
    expect(current.years.map((year) => year.year)).toEqual([2026]);
    expect(current.points.map((point) => point.value)).toEqual([4, 2, null, null, 5, 3]);
  });

  it('weights averages and spread by partial-period coverage when periods are partial', () => {
    const values = mapOf([
      { ...value(1, '2026-01', 2), coverage: 0.5 },
      value(1, '2026-02', 4),
    ]);
    const { current } = lifeMetricStats(area(), happiness, [happiness], values, today);
    // (2 * 0.5 + 4 * 1) / (0.5 + 1) = 5 / 1.5 = 3.3333...
    expect(current.allTime.average).toBeCloseTo(5 / 1.5, 6);
    expect(current.allTime.count).toBe(2);
    expect(current.allTime.deviation).toBeCloseTo(Math.sqrt((0.5 * (2 - 5 / 1.5) ** 2 + 1 * (4 - 5 / 1.5) ** 2) / 1.5), 6);
  });

  it('does not count the periods outside the metric’s or its area’s dates as missing', () => {
    const dated = metric({ id: 1, startsOn: '2026-02-15', endsOn: null });
    const values = mapOf([value(1, '2026-03', 4)]);
    // The area stops at the end of April: May is not tracked
    const stats = lifeMetricStats(area({ endsOn: '2026-04-30' }), dated, [dated], values, today);
    expect(stats.current.allTime.missing).toBe(2);
    expect(stats.current.years[0]).toMatchObject({ year: 2026, missing: 2, count: 1 });
  });

  it('has nothing missing for a metric with no value and no start', () => {
    expect(lifeMetricStats(area(), happiness, [happiness], new Map(), today).current).toMatchObject({ points: [], years: [], best: null, worst: null, allTime: { count: 0, missing: 0, average: null } });
  });

  it('finds the best and worst runs against the average, the way the metric is better', () => {
    const stress = metric({ id: 1, direction: 'lower' });
    const values = mapOf(['2025-01', '2025-02', '2025-03', '2025-04', '2025-05', '2025-06'].map((period, index) => value(1, period, [1, 1, 1, 5, 5, 2][index]!)));
    const { current } = lifeMetricStats(area(), stress, [stress], values, today);
    expect(current.allTime.average).toBeCloseTo(2.5);
    expect(current.best).toEqual({ length: 3, first: '2025-01', last: '2025-03' });
    expect(current.worst).toEqual({ length: 2, first: '2025-04', last: '2025-05' });

    const neutral = metric({ id: 1, direction: 'neutral' });
    expect(lifeMetricStats(area(), neutral, [neutral], values, today).current.best).toBeNull();
  });

  it('runs yes or no on the better answer, and a gap breaks a run', () => {
    const walked = metric({ id: 1, type: 'boolean', frequency: 'day', minValue: 0, maxValue: 1, labels: [] });
    const values = mapOf([value(1, '2026-06-01', 1), value(1, '2026-06-02', 1), value(1, '2026-06-04', 1), value(1, '2026-06-05', 0), value(1, '2026-06-06', 0)]);
    const { current } = lifeMetricStats(area(), walked, [walked], values, today);
    expect(current.best).toEqual({ length: 2, first: '2026-06-01', last: '2026-06-02' });
    expect(current.worst).toEqual({ length: 2, first: '2026-06-05', last: '2026-06-06' });
    expect(current.allTime.missing).toBe(9);
  });

  it('reads the metric it succeeds on the same scale as one series, and another definition apart', () => {
    const outOfTen = metric({ id: 1, maxValue: 10, archived: true, endsOn: '2025-12-31', replacedByMetricId: 2 });
    const sameScaleBefore = metric({ id: 3, archived: true, endsOn: '2024-12-31', replacedByMetricId: 1 });
    const now = metric({ id: 2, startsOn: '2026-01-01', replacesMetricId: 1 });
    const linked = metric({ ...outOfTen, replacesMetricId: 3 });
    const values = mapOf([value(3, '2024-12', 2), value(1, '2025-06', 8), value(2, '2026-01', 4)]);
    const stats = lifeMetricStats(area(), now, [sameScaleBefore, linked, now], values, '2026-02-10');
    expect(stats.current.metrics.map((each) => each.id)).toEqual([2]);
    expect(stats.earlier.map((series) => series.metrics.map((each) => each.id))).toEqual([[1], [3]]);

    const pooled = lifeMetricStats(area(), now, [metric({ ...linked, maxValue: 5 }), now], values, '2026-02-10');
    expect(pooled.current.metrics.map((each) => each.id)).toEqual([1, 2]);
    expect(pooled.current.allTime).toMatchObject({ count: 2, average: 6 });
  });

  it('averages no choice but counts its options, and has no scores for a text', () => {
    const company = metric({ id: 1, type: 'choice', direction: 'neutral', labels: [{ value: 1, label: 'Alone' }, { value: 2, label: 'Friends' }] });
    const values = mapOf([value(1, '2026-01', 2), value(1, '2026-02', 2), value(1, '2026-03', 1)]);
    const { current } = lifeMetricStats(area(), company, [company], values, today);
    expect(current.allTime).toMatchObject({ average: null, lowest: null, highest: null, count: 3 });
    expect(current.allTime.shares.get(2)).toBe(2);
    expect([hasScores(company), hasAverage(company), hasShares(company)]).toEqual([true, false, true]);
    expect([hasScores(metric({ type: 'text' })), hasShares(metric({ type: 'number' }))]).toEqual([false, false]);
    expect(sameScale(company, { ...company, labels: [{ value: 1, label: 'Solo' }, { value: 2, label: 'Pals' }] })).toBe(true);
    expect(sameScale(company, { ...company, labels: [{ value: 1, label: 'Alone' }] })).toBe(false);
  });
});

describe('lifeHeat', () => {
  it('spreads each type over its own scale, and a number over its range or its values', () => {
    expect(heatScaleOf(metric(), [])).toEqual({ low: 1, high: 5 });
    expect(heatScaleOf(metric({ type: 'frequency' }), [])).toEqual({ low: 0, high: 4 });
    expect(heatScaleOf(metric({ type: 'trend' }), [])).toEqual({ low: -2, high: 2 });
    expect(heatScaleOf(metric({ type: 'boolean' }), [])).toEqual({ low: 0, high: 1 });
    expect(heatScaleOf(metric({ type: 'number', minValue: 0, maxValue: 100 }), [50])).toEqual({ low: 0, high: 100 });
    expect(heatScaleOf(metric({ type: 'number', minValue: 0, maxValue: null }), [70, 80])).toEqual({ low: 70, high: 80 });
    expect(heatScaleOf(metric({ type: 'number', minValue: null, maxValue: null }), [])).toBeNull();
    expect(heatScaleOf(metric({ type: 'number', minValue: null, maxValue: null }), [3, 3])).toBeNull();
    expect(heatScaleOf(metric({ type: 'choice' }), [1, 2])).toBeNull();
  });

  it('gives good the same colour whichever way is better, and only a shade without one', () => {
    const scale = { low: 1, high: 5 };
    expect(heatOf({ direction: 'higher' }, scale, 5)).toEqual({ tone: 'good', level: 4 });
    expect(heatOf({ direction: 'lower' }, scale, 5)).toEqual({ tone: 'good', level: 0 });
    expect(heatOf({ direction: 'lower' }, scale, 2)).toEqual({ tone: 'good', level: 3 });
    expect(heatOf({ direction: 'neutral' }, scale, 3)).toEqual({ tone: 'scale', level: 2 });
    expect(heatOf({ direction: 'higher' }, scale, 9)).toEqual({ tone: 'good', level: 4 });
    expect(heatOf({ direction: 'higher' }, null, 3)).toBeNull();
    expect(heatOf({ direction: 'higher' }, scale, null)).toBeNull();
    expect(heatClass({ tone: 'scale', level: 2 })).toBe('life-heat life-heat--scale-2');
  });
});
