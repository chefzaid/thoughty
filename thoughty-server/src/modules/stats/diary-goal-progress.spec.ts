import { currentRun, longestRun, measureDiaryGoal, type DayWriting } from './diary-goal-progress';

const days = (writing: Record<string, Partial<DayWriting>>) =>
  new Map(Object.entries(writing).map(([day, value]) => [day, { entries: 0, words: 0, ...value }]));

describe('currentRun', () => {
  const met = new Set(['2026-10-24', '2026-10-25', '2026-10-26', '2026-10-27']);

  it('counts the periods in a row that end at the current one', () => {
    expect(currentRun(met, '2026-10-27', 1)).toBe(4);
  });

  it('counts back from the period before when the current one is not met yet', () => {
    expect(currentRun(met, '2026-10-28', 1)).toBe(4);
  });

  it('starts from nothing after a missed period, and steps by weeks', () => {
    expect(currentRun(met, '2026-10-29', 1)).toBe(0);
    expect(currentRun(new Set(['2026-10-12', '2026-10-19']), '2026-10-26', 7)).toBe(2);
  });
});

describe('longestRun', () => {
  it('finds the longest run with its first and last day, the earliest of equal runs', () => {
    expect(longestRun(['2026-02-27', '2026-02-28', '2026-03-01', '2026-03-05', '2026-03-06', '2026-03-07'], 1)).toEqual({
      length: 3,
      start: '2026-02-27',
      end: '2026-03-01',
    });
    expect(longestRun(['2026-10-01', '2026-10-03', '2026-10-04'], 1)).toEqual({ length: 2, start: '2026-10-03', end: '2026-10-04' });
  });

  it('steps by weeks, counts a lone period as a run of one, and finds none in no periods', () => {
    expect(longestRun(['2026-10-12', '2026-10-19', '2026-11-02'], 7)).toEqual({ length: 2, start: '2026-10-12', end: '2026-10-19' });
    expect(longestRun(['2026-10-12'], 1)).toEqual({ length: 1, start: '2026-10-12', end: '2026-10-12' });
    expect(longestRun([], 1)).toBeNull();
  });
});

describe('measureDiaryGoal', () => {
  it('counts the words of today and the days in a row that met the goal', () => {
    const progress = measureDiaryGoal('words_per_day', 100, days({
      '2026-10-20': { words: 150 },
      '2026-10-21': { words: 99 },
      '2026-10-22': { words: 100 },
      '2026-10-23': { words: 300 },
      '2026-10-24': { words: 120 },
      '2026-10-25': { words: 101 },
      '2026-10-26': { words: 200 },
      '2026-10-27': { words: 40 },
    }), '2026-10-27', 'monday');

    expect(progress).toEqual({
      period: 'day',
      periodStart: '2026-10-27',
      progress: 40,
      met: false,
      // Today is not met yet, which does not break the five days before it
      currentStreak: 5,
      longestStreak: 5,
      metPeriods: ['2026-10-20', '2026-10-22', '2026-10-23', '2026-10-24', '2026-10-25', '2026-10-26'],
    });
  });

  it('counts today in the streak once it meets the goal, and a missed day ends it', () => {
    const progress = measureDiaryGoal('words_per_day', 10, days({
      '2026-10-24': { words: 10 },
      '2026-10-26': { words: 10 },
      '2026-10-27': { words: 12 },
    }), '2026-10-27', 'monday');

    expect(progress).toEqual(expect.objectContaining({ progress: 12, met: true, currentStreak: 2, longestStreak: 2 }));
  });

  it('sums the entries of each Monday-to-Sunday week, across months and years', () => {
    const progress = measureDiaryGoal('entries_per_week', 3, days({
      '2025-12-22': { entries: 3 },
      '2025-12-29': { entries: 1 },
      '2026-01-01': { entries: 1 },
      '2026-01-04': { entries: 1 },
      '2026-01-05': { entries: 2 },
      '2026-01-07': { entries: 1 },
      '2026-01-12': { entries: 2 },
    }), '2026-01-14', 'monday');

    expect(progress).toEqual({
      period: 'week',
      periodStart: '2026-01-12',
      progress: 2,
      met: false,
      currentStreak: 3,
      longestStreak: 3,
      metPeriods: ['2025-12-22', '2025-12-29', '2026-01-05'],
    });
  });

  it('starts weeks on the writer’s week start: Sunday to Saturday, or Saturday to Friday', () => {
    const writing = days({ '2026-01-03': { entries: 1 }, '2026-01-04': { entries: 1 }, '2026-01-10': { entries: 1 } });
    expect(measureDiaryGoal('entries_per_week', 2, writing, '2026-01-10', 'sunday')).toEqual(expect.objectContaining({
      periodStart: '2026-01-04', progress: 2, met: true, metPeriods: ['2026-01-04'],
    }));
    expect(measureDiaryGoal('entries_per_week', 2, writing, '2026-01-10', 'saturday')).toEqual(expect.objectContaining({
      periodStart: '2026-01-10', progress: 1, met: false, metPeriods: ['2026-01-03'],
    }));
  });

  it('leaves out entries dated after today and starts from nothing without writing', () => {
    expect(measureDiaryGoal('entries_per_week', 1, days({ '2026-10-28': { entries: 4 } }), '2026-10-27', 'monday')).toEqual({
      period: 'week',
      periodStart: '2026-10-26',
      progress: 0,
      met: false,
      currentStreak: 0,
      longestStreak: 0,
      metPeriods: [],
    });
  });

  it('keeps the longest streak apart from a broken current one', () => {
    const progress = measureDiaryGoal('entries_per_week', 1, days({
      '2026-09-07': { entries: 1 },
      '2026-09-14': { entries: 1 },
      '2026-09-21': { entries: 1 },
      '2026-10-19': { entries: 1 },
    }), '2026-10-27', 'monday');

    expect(progress).toEqual(expect.objectContaining({ currentStreak: 1, longestStreak: 3 }));
  });
});
