import { LIFE_ON_THIS_DAY_ITEMS } from './life-on-this-day';
import { LifeOnThisDayService } from './life-on-this-day.service';

describe('LifeOnThisDayService', () => {
  const repository = { query: jest.fn() };
  const service = new LifeOnThisDayService(repository as never);

  it('asks for the writer’s items on the month and day in earlier years, and gives the years as numbers', async () => {
    const row = { itemId: 120, title: 'Lisbon', logId: 4, logName: 'Trips', logIcon: null, areaId: 1, occurredOn: '2025-12-08', endedOn: '2025-12-14', day: '2025-12-10' };
    repository.query.mockResolvedValue([{ ...row, yearsAgo: '1' }]);

    await expect(service.items(7, '2026-12-10')).resolves.toEqual({ items: [{ ...row, yearsAgo: 1 }] });
    expect(repository.query).toHaveBeenCalledWith(expect.stringContaining('make_interval'), [7, '2026-12-10', 2026, LIFE_ON_THIS_DAY_ITEMS]);
  });
});
