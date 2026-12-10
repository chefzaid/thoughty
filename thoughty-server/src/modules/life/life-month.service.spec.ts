import { LIFE_MONTH_LOGS, LIFE_MONTH_TITLES } from './life-month';
import { LifeMonthService } from './life-month.service';

describe('LifeMonthService', () => {
  it('asks for the logs of the whole month, February’s last day included, and gives the counts as numbers', async () => {
    const repository = { query: jest.fn().mockResolvedValue([{ logId: 4, logName: 'Trips', logIcon: null, count: '2', titles: ['Lisbon', 'Porto'] }]) };
    const service = new LifeMonthService(repository as never);

    await expect(service.logs(7, 2028, 2)).resolves.toEqual([{ logId: 4, logName: 'Trips', logIcon: null, count: 2, titles: ['Lisbon', 'Porto'] }]);
    expect(repository.query).toHaveBeenCalledWith(expect.stringContaining('BETWEEN $2::date AND $3::date'), [7, '2028-02-01', '2028-02-29', LIFE_MONTH_LOGS, LIFE_MONTH_TITLES]);
    await service.logs(7, 2026, 12);
    expect(repository.query).toHaveBeenLastCalledWith(expect.any(String), [7, '2026-12-01', '2026-12-31', LIFE_MONTH_LOGS, LIFE_MONTH_TITLES]);
  });
});
