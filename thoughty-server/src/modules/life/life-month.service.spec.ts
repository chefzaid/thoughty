import { computeLifeMonthScores, LIFE_MONTH_LOGS, LIFE_MONTH_TITLES } from './life-month';
import { LifeMonthService } from './life-month.service';

describe('LifeMonthService', () => {
  it('asks for the non-sensitive logs of the whole month, February’s last day included, and gives the counts as numbers', async () => {
    const repository = { query: jest.fn().mockResolvedValue([{ logId: 4, logName: 'Trips', logIcon: null, count: '2', titles: ['Lisbon', 'Porto'] }]) };
    const service = new LifeMonthService(repository as never);

    await expect(service.logs(7, 2028, 2)).resolves.toEqual([{ logId: 4, logName: 'Trips', logIcon: null, count: 2, titles: ['Lisbon', 'Porto'] }]);
    expect(repository.query).toHaveBeenCalledWith(expect.stringContaining('a.sensitive = FALSE'), [7, '2028-02-01', '2028-02-29', LIFE_MONTH_LOGS, LIFE_MONTH_TITLES]);
    await service.logs(7, 2026, 12);
    expect(repository.query).toHaveBeenLastCalledWith(expect.any(String), [7, '2026-12-01', '2026-12-31', LIFE_MONTH_LOGS, LIFE_MONTH_TITLES]);
  });

  it('computes the month’s 0–10 area scores and weighted life score from non-sensitive areas, highest first', async () => {
    const repository = {
      query: jest.fn().mockResolvedValue([
        { areaId: 1, areaName: 'Health', areaIcon: '🏃', areaPosition: 0, areaWeight: '1', metricId: 10, metricWeight: '1', direction: 'higher', minValue: '1', maxValue: '5', value: '4' },
        { areaId: 1, areaName: 'Health', areaIcon: '🏃', areaPosition: 0, areaWeight: '1', metricId: 11, metricWeight: '3', direction: 'lower', minValue: '1', maxValue: '5', value: '3' },
        { areaId: 2, areaName: 'Work', areaIcon: '💼', areaPosition: 1, areaWeight: '2', metricId: 12, metricWeight: '1', direction: 'higher', minValue: '1', maxValue: '5', value: '5' },
        { areaId: 2, areaName: 'Work', areaIcon: '💼', areaPosition: 1, areaWeight: '2', metricId: 12, metricWeight: '1', direction: 'higher', minValue: '1', maxValue: '5', value: '3' },
      ]),
    };
    const service = new LifeMonthService(repository as never);

    // Health: metric 10 = 7.5 (w=1), metric 11 = 5.0 (w=3) -> (7.5 + 15) / 4 = 5.625 (areaWeight 1)
    // Work: metric 12 averages 10 and 5 = 7.5 (areaWeight 2)
    // Life: (5.625 * 1 + 7.5 * 2) / 3 = 6.875
    const result = await service.scores(7, 2026, 10);
    expect(repository.query).toHaveBeenCalledWith(expect.stringContaining('a.sensitive = FALSE'), [7, '2026-10-01', '2026-10-31']);
    expect(result.life).toBeCloseTo(6.875);
    expect(result.areas).toEqual([
      { areaId: 2, areaName: 'Work', areaIcon: '💼', score: 7.5 },
      { areaId: 1, areaName: 'Health', areaIcon: '🏃', score: 5.625 },
    ]);
    expect(computeLifeMonthScores([])).toEqual({ life: null, areas: [] });
  });

  it('loads non-sensitive AI context respecting diary AI modes, scope, consent and linked entries', async () => {
    const repository = {
      query: jest.fn()
        .mockResolvedValueOnce([
          { areaId: 1, areaName: 'Health', areaIcon: '🏃', areaPosition: 0, areaWeight: '1', metricId: 10, metricWeight: '1', direction: 'higher', minValue: '1', maxValue: '5', value: '4' },
        ])
        .mockResolvedValueOnce([
          { logId: 5, logName: 'Books', logIcon: '📚', count: '2', titles: ['Dune', 'Earthsea'] },
        ]),
    };
    const service = new LifeMonthService(repository as never);

    const context = await service.contextForAi(
      7,
      { from: '2026-11-15', to: '2026-11-21' },
      { scopeDiaryId: 3, consentedDiaryId: 3, entryId: 99 },
    );
    expect(context).toEqual({
      scores: { life: 7.5, areas: [{ areaId: 1, areaName: 'Health', areaIcon: '🏃', score: 7.5 }] },
      logs: [{ logId: 5, logName: 'Books', logIcon: '📚', count: 2, titles: ['Dune', 'Earthsea'] }],
    });
    expect(repository.query).toHaveBeenNthCalledWith(
      1,
      expect.stringContaining("d.ai_mode = 'on'"),
      [7, '2026-11-15', '2026-11-21', 3, 3],
    );
    expect(repository.query).toHaveBeenNthCalledWith(
      2,
      expect.stringContaining('a.sensitive = FALSE'),
      [7, '2026-11-15', '2026-11-21', LIFE_MONTH_LOGS, LIFE_MONTH_TITLES, 3, 3, 99],
    );

    repository.query.mockResolvedValueOnce([]).mockResolvedValueOnce([]);
    await expect(service.contextForAi(7, { from: '2026-11-15', to: '2026-11-21' })).resolves.toBeNull();
  });
});
