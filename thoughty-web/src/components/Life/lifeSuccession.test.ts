import { describe, expect, it } from 'vitest';

import { metric, t } from './life.test-helpers';
import { earlierMetricOf, predecessorOf, successionNote, successorOf } from './lifeSuccession';

describe('lifeSuccession', () => {
  const old = metric({ id: 5, maxValue: 10, labels: [], archived: true, endsOn: '2026-03-01', replacedByMetricId: 6 });
  const current = metric({ id: 6, startsOn: '2026-03-02', replacesMetricId: 5 });
  const weekly = metric({ id: 7, frequency: 'week', startsOn: '2026-03-02', replacesMetricId: 5 });

  it('finds a metric’s predecessor and successor in its area', () => {
    expect(predecessorOf(current, [old, current])).toBe(old);
    expect(successorOf(old, [old, current])).toBe(current);
    expect(predecessorOf(current, [current])).toBeNull();
    expect(successorOf(current, [old, current])).toBeNull();
  });

  it('shows the earlier values only of a predecessor tracked as often', () => {
    expect(earlierMetricOf(current, [old, current])).toBe(old);
    expect(earlierMetricOf(weekly, [old, weekly])).toBeNull();
  });

  it('says what a metric became, or what it continues', () => {
    expect(successionNote(old, [old, current], 'en', t)).toBe('Redefined as Happiness from March 2, 2026');
    expect(successionNote(current, [old, current], 'en', t)).toBe('Continues Happiness (Rating 1–10 · Monthly), tracked until March 1, 2026');
    expect(successionNote(metric(), [metric()], 'en', t)).toBeNull();
  });
});
