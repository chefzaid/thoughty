import { BadRequestException, NotFoundException } from '@nestjs/common';
import { expectApiError } from '@/common/errors/api-error.test-helpers';
import { assertLifeDates, dayBefore, followLifeEra, resolveLifeDates } from './life-dates';

describe('Life ERP dates', () => {
  const era = { id: 4, userId: 7, startDate: '2019-03-01', endDate: '2021-08-31' };
  const managerWith = (found: unknown) => {
    const findOne = jest.fn().mockResolvedValue(found);
    return { manager: { getRepository: jest.fn(() => ({ findOne })) } as never, findOne };
  };

  it('takes an era’s first and last days, only from the writer’s own eras', async () => {
    const { manager, findOne } = managerWith(era);
    await expect(resolveLifeDates(manager, 7, null, { eraId: 4, startsOn: '2000-01-01' }))
      .resolves.toEqual({ startsOn: '2019-03-01', endsOn: '2021-08-31', eraId: 4 });
    expect(findOne).toHaveBeenCalledWith({ where: { id: 4, userId: 7 } });

    await expectApiError(resolveLifeDates(managerWith(null).manager, 7, null, { eraId: 9 }), NotFoundException, 'LIFE_ERA_NOT_FOUND');
  });

  it('keeps the dates as they are, an era’s included, until dates are typed or the era let go', async () => {
    const { manager } = managerWith(null);
    const following = { startsOn: '2019-03-01', endsOn: '2021-08-31', eraId: 4 };
    await expect(resolveLifeDates(manager, 7, following, {})).resolves.toEqual(following);
    await expect(resolveLifeDates(manager, 7, following, { endsOn: null })).resolves.toEqual({ startsOn: '2019-03-01', endsOn: null, eraId: null });
    await expect(resolveLifeDates(manager, 7, following, { eraId: null })).resolves.toEqual({ ...following, eraId: null });
    await expect(resolveLifeDates(manager, 7, null, { startsOn: '2026-01-01' })).resolves.toEqual({ startsOn: '2026-01-01', endsOn: null, eraId: null });
  });

  it('refuses an end before the start, or a year outside 1900 to 2100', async () => {
    const { manager } = managerWith(null);
    await expectApiError(resolveLifeDates(manager, 7, null, { startsOn: '2026-02-01', endsOn: '2026-01-31' }), BadRequestException, 'LIFE_DATES_INVALID');
    expect(() => assertLifeDates({ startsOn: '1899-12-31', endsOn: null })).toThrow(BadRequestException);
    expect(() => assertLifeDates({ startsOn: null, endsOn: '2101-01-01' })).toThrow(BadRequestException);
    expect(() => assertLifeDates({ startsOn: '2026-01-01', endsOn: '2026-01-01' })).not.toThrow();
  });

  it('gives the day before, across months and leap years', () => {
    expect(dayBefore('2026-03-01')).toBe('2026-02-28');
    expect(dayBefore('2024-03-01')).toBe('2024-02-29');
    expect(dayBefore('2026-01-01')).toBe('2025-12-31');
  });

  it('moves the areas and metrics that follow an era to its new dates', async () => {
    const manager = { query: jest.fn().mockResolvedValue([]) };
    await followLifeEra(manager, { id: 4, startDate: '2019-01-01', endDate: null });
    expect(manager.query).toHaveBeenCalledWith(expect.stringContaining('UPDATE life_areas SET starts_on = $2, ends_on = $3'), [4, '2019-01-01', null]);
    expect(manager.query).toHaveBeenCalledWith(expect.stringContaining('UPDATE life_metrics SET starts_on = $2, ends_on = $3'), [4, '2019-01-01', null]);
  });
});
