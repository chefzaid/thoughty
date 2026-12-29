import { describe, expect, it } from 'vitest';

import type { LifeLog, LifeLogItem } from '../../services/api';
import { advanceRepeat, daysBetween, nextRenewalDate, summarizeRecurringLog } from './lifeRecurringCosts';

const log: LifeLog = {
  id: 4, areaId: 1, name: 'Subscriptions', icon: '💳', position: 0, archived: false, itemCount: 0,
  fields: [
    { id: 10, logId: 4, name: 'Cost', type: 'money', minValue: 0, maxValue: null, unit: '€', labels: [], position: 0 },
  ],
};

const item = (overrides: Partial<LifeLogItem>, cost?: number): LifeLogItem => ({
  id: 1, logId: 4, title: 'Music', status: 'in_progress', occurredOn: '2026-01-15', endedOn: null,
  repeatEvery: 'month', repeatUntil: null, tags: [], createdAt: '', updatedAt: '',
  values: cost === undefined ? [] : [{ fieldId: 10, value: cost, text: null, date: null }],
  ...overrides,
});

describe('lifeRecurringCosts', () => {
  it('advances weekly, monthly (clamping month ends) and yearly dates accurately', () => {
    expect(advanceRepeat('2026-01-31', 'month', 1)).toBe('2026-02-28');
    expect(advanceRepeat('2024-01-31', 'month', 1)).toBe('2024-02-29');
    expect(advanceRepeat('2024-02-29', 'year', 1)).toBe('2025-02-28');
    expect(advanceRepeat('2026-01-05', 'week', 2)).toBe('2026-01-19');
    expect(daysBetween('2026-06-01', '2026-06-15')).toBe(14);
  });

  it('computes the next renewal date on or after today and respects repeatUntil and status', () => {
    expect(nextRenewalDate(item({ occurredOn: '2026-01-31', repeatEvery: 'month' }), '2026-02-20')).toEqual({ date: '2026-02-28', daysUntil: 8 });
    expect(nextRenewalDate(item({ occurredOn: '2026-06-15', repeatEvery: 'year' }), '2026-06-15')).toEqual({ date: '2026-06-15', daysUntil: 0 });
    expect(nextRenewalDate(item({ occurredOn: '2026-07-01', repeatEvery: 'month' }), '2026-06-15')).toEqual({ date: '2026-07-01', daysUntil: 16 });
    expect(nextRenewalDate(item({ occurredOn: '2026-01-05', repeatEvery: 'month', repeatUntil: '2026-05-31' }), '2026-06-15')).toBeNull();
    expect(nextRenewalDate(item({ status: 'abandoned' }), '2026-06-15')).toBeNull();
    expect(nextRenewalDate(item({ status: 'wishlist' }), '2026-06-15')).toBeNull();
    expect(nextRenewalDate(item({ repeatEvery: null }), '2026-06-15')).toBeNull();
  });

  it('totals monthly and yearly costs across weekly, monthly and yearly bills and flags upcoming renewals', () => {
    const items = [
      item({ id: 1, title: 'Music', occurredOn: '2026-01-20', repeatEvery: 'month' }, 10), // 120/yr, renews 2026-06-20 (5d)
      item({ id: 2, title: 'Domain', occurredOn: '2025-11-10', repeatEvery: 'year' }, 24), // 24/yr, renews 2026-11-10 (148d)
      item({ id: 3, title: 'Weekly box', occurredOn: '2026-06-01', repeatEvery: 'week' }, 5), // 260/yr, renews 2026-06-15 (0d)
      item({ id: 4, title: 'Cancelled', status: 'abandoned', occurredOn: '2026-01-01', repeatEvery: 'month' }, 99),
      item({ id: 5, title: 'Ended', occurredOn: '2025-01-01', repeatEvery: 'month', repeatUntil: '2026-02-01' }, 50),
      item({ id: 6, title: 'Ending soon', occurredOn: '2026-01-10', repeatEvery: 'month', repeatUntil: '2026-06-30' }, 12), // 144/yr, endingSoon
    ];

    const summary = summarizeRecurringLog(log, items, '2026-06-15', 30);

    expect(summary.activeCount).toBe(4);
    expect(summary.currency).toBe('€');
    expect(summary.hasAmounts).toBe(true);
    // 120 + 24 + 260 + 144 = 548/yr -> 45.67/mo
    expect(summary.yearlyTotal).toBe(548);
    expect(summary.monthlyTotal).toBe(45.67);
    expect(summary.entries.map((entry) => [entry.item.title, entry.nextRenewal, entry.daysUntil])).toEqual([
      ['Weekly box', '2026-06-15', 0],
      ['Music', '2026-06-20', 5],
      ['Domain', '2026-11-10', 148],
      ['Ending soon', null, null],
    ]);
    expect(summary.upcoming.map((entry) => entry.item.title)).toEqual(['Weekly box', 'Music', 'Ending soon']);
  });
});
