import { IsNull, Not } from 'typeorm';
import { calendarDouble } from '@/modules/writers-calendar/writers-calendar.test-helpers';
import { StatsGoalService } from './stats-goal.service';

describe('StatsGoalService', () => {
  const diaryRepository = { find: jest.fn() };
  const entryRepository = { query: jest.fn() };
  const service = new StatsGoalService(diaryRepository as never, entryRepository as never, calendarDouble() as never);

  beforeEach(() => jest.clearAllMocks());

  it('measures nothing when no diary in scope has a goal', async () => {
    diaryRepository.find.mockResolvedValue([]);

    await expect(service.analyze(7, 3, '2026-10-27')).resolves.toEqual([]);
    expect(diaryRepository.find).toHaveBeenCalledWith(expect.objectContaining({
      where: { userId: 7, goalType: Not(IsNull()), id: 3 },
    }));
    expect(entryRepository.query).not.toHaveBeenCalled();
  });

  it('measures every diary’s goal from the writer’s entries up to their day', async () => {
    diaryRepository.find.mockResolvedValue([
      { id: 1, name: 'Morning pages', icon: '☀️', goalType: 'words_per_day', goalTarget: 50 },
      { id: 2, name: 'Work', icon: '💼', goalType: 'entries_per_week', goalTarget: 2 },
      { id: 4, name: 'Broken', icon: '📓', goalType: 'entries_per_week', goalTarget: null },
    ]);
    entryRepository.query.mockResolvedValue([
      { diaryId: '1', day: '2026-10-26', entries: '1', words: '80' },
      { diaryId: 1, day: '2026-10-27', entries: 2, words: 20 },
      { diaryId: '2', day: '2026-10-26', entries: '2', words: '10' },
    ]);

    const goals = await service.analyze(7, undefined, '2026-10-27');

    expect(diaryRepository.find).toHaveBeenCalledWith(expect.objectContaining({ where: { userId: 7, goalType: Not(IsNull()) } }));
    const [sql, parameters] = entryRepository.query.mock.calls[0] as [string, unknown[]];
    // Each diary counts the entries homed or shown in it (ADR 0027)
    expect(sql).toContain('CROSS JOIN LATERAL');
    expect(sql).toContain('FROM entry_diaries sed');
    expect(sql).toContain('e.user_id = $1 AND e.deleted_at IS NULL');
    expect(sql).toContain('GROUP BY shown.diary_id, e.date');
    expect(parameters).toEqual([7, [1, 2, 4], '2026-10-27']);
    expect(goals).toEqual([
      expect.objectContaining({
        diaryId: 1, diaryName: 'Morning pages', diaryIcon: '☀️', goalType: 'words_per_day', goalTarget: 50,
        period: 'day', progress: 20, met: false, currentStreak: 1, metPeriods: ['2026-10-26'],
      }),
      expect.objectContaining({
        diaryId: 2, goalType: 'entries_per_week', period: 'week', periodStart: '2026-10-26', progress: 2, met: true, currentStreak: 1,
      }),
    ]);
  });
});
