import { describe, expect, it } from 'vitest';

import type { CorrelationLink, CorrelationSeries } from './lifeCorrelations';
import { latestRun, lifeInsights, splitOf, unusualLatest } from './lifeInsights';

const monthly = (key: string, values: (number | null)[], direction: CorrelationSeries['direction'] = 'higher', first = 1): CorrelationSeries => ({
  key,
  source: 'metric',
  name: key,
  areaId: 1,
  direction,
  values: new Map(values.flatMap((value, index) => (value === null ? [] : [[`2025-${String(first + index).padStart(2, '0')}`, value] as const]))),
});
const link = (x: CorrelationSeries, y: CorrelationSeries, lag = 0): CorrelationLink => ({ x, y, lag, r: 0.9, count: 8 });

describe('unusual latest values', () => {
  const stress = monthly('stress', [3, 3, 4, 3, 3, 4, 3, 3, 9], 'lower');

  it('tells a latest value two standard deviations from the earlier ones, worse or better by the metric’s direction', () => {
    expect(unusualLatest(stress, 'month', '2025-09-15')).toMatchObject({ kind: 'unusual', period: '2025-09', value: 9, average: 3.25, high: true, tone: 'worse' });
    expect(unusualLatest(monthly('sleep', [3, 3, 4, 3, 3, 4, 3, 3, 9]), 'month', '2025-10-02')).toMatchObject({ high: true, tone: 'better' });
    expect(unusualLatest(monthly('sleep', [3, 3, 4, 3, 3, 4, 3, 3, 1]), 'month', '2025-09-15')).toMatchObject({ high: false, tone: 'worse' });
  });

  it('says nothing of an old value, a usual one, a flat history or too short a one', () => {
    expect(unusualLatest(stress, 'month', '2025-12-15')).toBeNull();
    expect(unusualLatest(monthly('sleep', [3, 3, 4, 3, 3, 4, 3, 3, 4]), 'month', '2025-09-15')).toBeNull();
    expect(unusualLatest(monthly('sleep', [3, 3, 3, 3, 3, 3, 3, 9]), 'month', '2025-08-15')).toBeNull();
    expect(unusualLatest(monthly('sleep', [3, 4, 3, 4, 3, 9]), 'month', '2025-06-15')).toBeNull();
    // A value after today is not the latest
    expect(unusualLatest(stress, 'month', '2025-08-15')).toBeNull();
  });
});

describe('runs', () => {
  it('counts the changes the same way up to the latest period, worse when a better-higher metric falls', () => {
    expect(latestRun(monthly('mood', [5, 4, 4, 3, 2, 1]), 'month', '2025-07-02')).toMatchObject({ kind: 'run', count: 3, from: 4, to: 1, rising: false, tone: 'worse' });
    expect(latestRun(monthly('stress', [5, 4, 4, 3, 2, 1], 'lower'), 'month', '2025-06-30')).toMatchObject({ count: 3, tone: 'better' });
    expect(latestRun(monthly('mood', [1, 2, 3, 4, 5]), 'month', '2025-05-10')).toMatchObject({ count: 4, from: 1, to: 5, rising: true, tone: 'better' });
  });

  it('ends a run at a gap, a turn or an equal value, and needs three changes and a recent latest period', () => {
    expect(latestRun(monthly('mood', [5, 4, null, 3, 2, 1]), 'month', '2025-06-10')).toBeNull();
    expect(latestRun(monthly('mood', [1, 5, 4, 3, 2]), 'month', '2025-05-10')).toMatchObject({ count: 3 });
    expect(latestRun(monthly('mood', [3, 2, 1]), 'month', '2025-03-10')).toBeNull();
    expect(latestRun(monthly('mood', [5, 4, 3, 2]), 'month', '2025-09-10')).toBeNull();
  });
});

describe('splits and the insights told', () => {
  const social = monthly('social', [1, 2, 3, 4, 5, 6, 7, 8], 'neutral');
  const happiness = monthly('happiness', [2, 2, 3, 3, 5, 5, 6, 6]);

  it('compares the second series’ average above and at or below the first one’s median', () => {
    expect(splitOf(link(social, happiness))).toEqual({ kind: 'split', x: social, y: happiness, threshold: 4, above: 5.5, below: 2.5 });
    expect(splitOf(link(monthly('few', [1, 2, 3, 4]), happiness))).toBeNull();
    expect(splitOf(link(monthly('none', [], 'neutral', 12), happiness))).toBeNull();
  });

  it('tells worse news first, then better, then what the same period’s links mean, up to the limit', () => {
    // An unusually low mood this month, and sleep rising every month without being unusual
    const falling = monthly('mood', [3, 3, 3, 4, 3, 3, 4, 0]);
    const rising = monthly('sleep', [1, 2, 3, 4, 5, 6, 7, 7.5]);
    const insights = lifeInsights([rising, falling, social], [link(social, happiness), link(social, rising, 1)], 'month', '2025-08-20', 10);
    expect(insights.map((insight) => [insight.kind, insight.kind === 'split' ? insight.x.key : insight.series.key])).toEqual([
      ['unusual', 'mood'], ['run', 'sleep'], ['split', 'social'],
    ]);
    expect(lifeInsights([rising, falling, social], [link(social, happiness)], 'month', '2025-08-20', 2)).toHaveLength(2);
  });
});
