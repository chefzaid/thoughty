import { dueRepeatDays, repeatDay, type RepeatingItem } from './life-log-repeats';

const monthly: RepeatingItem = { occurredOn: '2026-01-31', endedOn: null, repeatEvery: 'month', repeatUntil: null, repeatedOn: null };

describe('repeating log items', () => {
  it('falls a week, a month or a year later, the last day of a shorter month standing in', () => {
    expect(repeatDay('2026-12-29', 'week', 1)).toBe('2027-01-05');
    expect([1, 2, 3, 13].map((times) => repeatDay('2026-01-31', 'month', times))).toEqual(['2026-02-28', '2026-03-31', '2026-04-30', '2027-02-28']);
    expect([1, 2, 4].map((times) => repeatDay('2024-02-29', 'year', times))).toEqual(['2025-02-28', '2026-02-28', '2028-02-29']);
  });

  it('adds the days due after the last copy, up to today and the last day, at most the limit', () => {
    expect(dueRepeatDays(monthly, '2026-04-29', 10)).toEqual(['2026-02-28', '2026-03-31']);
    expect(dueRepeatDays({ ...monthly, repeatedOn: '2026-02-28' }, '2026-04-30', 10)).toEqual(['2026-03-31', '2026-04-30']);
    expect(dueRepeatDays({ ...monthly, repeatUntil: '2026-03-30' }, '2026-12-31', 10)).toEqual(['2026-02-28']);
    expect(dueRepeatDays(monthly, '2026-12-31', 3)).toEqual(['2026-02-28', '2026-03-31', '2026-04-30']);
    expect(dueRepeatDays(monthly, '2026-01-31', 10)).toEqual([]);
    expect(dueRepeatDays(monthly, '2026-12-31', 0)).toEqual([]);
  });
});
