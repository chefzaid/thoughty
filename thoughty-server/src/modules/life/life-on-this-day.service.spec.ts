import { LIFE_ON_THIS_DAY_ITEMS, LIFE_ON_THIS_DAY_VALUES, LIFE_ON_THIS_DAY_YEARS } from './life-on-this-day';
import { LifeOnThisDayService } from './life-on-this-day.service';

describe('LifeOnThisDayService', () => {
  const repository = { query: jest.fn() };
  const service = new LifeOnThisDayService(repository as never);

  it('asks for the writer’s items and daily values on the month and day in earlier years, and gives the numbers as numbers', async () => {
    const row = { itemId: 120, title: 'Lisbon', logId: 4, logName: 'Trips', logIcon: null, areaId: 1, occurredOn: '2025-12-08', endedOn: '2025-12-14', day: '2025-12-10' };
    const value = { day: '2025-12-10', metricId: 12, metricName: 'Mood', areaId: 1, areaName: 'Life', areaIcon: '🙂', type: 'rating', unit: null, labels: [{ value: 4, label: 'Good' }] };
    repository.query
      .mockResolvedValueOnce([{ ...row, yearsAgo: '1' }])
      .mockResolvedValueOnce([{ ...value, yearsAgo: '1', minValue: '1.000000', maxValue: '5.000000', value: '4.000000' }]);

    await expect(service.items(7, '2026-12-10')).resolves.toEqual({
      items: [{ ...row, yearsAgo: 1 }],
      values: [{ ...value, yearsAgo: 1, minValue: 1, maxValue: 5, value: 4 }],
    });
    expect(repository.query).toHaveBeenCalledWith(expect.stringContaining('make_interval'), [7, '2026-12-10', 2026, LIFE_ON_THIS_DAY_ITEMS]);
    expect(repository.query).toHaveBeenCalledWith(expect.stringContaining("m.frequency = 'day'"), [7, '2026-12-10', LIFE_ON_THIS_DAY_YEARS, LIFE_ON_THIS_DAY_VALUES]);
  });
});
