import { BadRequestException, NotFoundException } from '@nestjs/common';
import { expectApiError } from '@/common/errors/api-error.test-helpers';
import { LIFE_OUTLOOK_LIMIT } from './dto';
import { LifeOutlooksService } from './life-outlooks.service';
import { repositoryDouble } from './life.test-helpers';

describe('LifeOutlooksService', () => {
  let outlooks: ReturnType<typeof repositoryDouble>;
  let service: LifeOutlooksService;

  beforeEach(() => {
    outlooks = repositoryDouble();
    service = new LifeOutlooksService(outlooks.repository as never);
  });

  it('refuses a year no period can be in, and an area that is not the writer’s', async () => {
    await expectApiError(service.set(7, 1899, { hope: 5 }), BadRequestException, 'LIFE_PERIOD_INVALID');
    await expectApiError(service.set(7, 2101, { hope: 5 }), BadRequestException, 'LIFE_PERIOD_INVALID');
    await expectApiError(service.set(7, 2026, { areaId: 4, hope: 5 }), NotFoundException, 'LIFE_AREA_NOT_FOUND');
    expect(outlooks.repository.query).toHaveBeenCalledWith('SELECT id FROM life_areas WHERE id = $1 AND user_id = $2', [4, 7]);
    expect(outlooks.repository.manager.transaction).not.toHaveBeenCalled();
  });

  it('adds an outlook under the writer’s lock, up to the limit', async () => {
    outlooks.repository.findOne.mockResolvedValue(null);

    await expect(service.set(7, 2026, { hope: 7, intention: 'Slow down' })).resolves.toEqual({
      outlook: expect.objectContaining({ id: 3, year: 2026, areaId: null, hope: 7, intention: 'Slow down' }),
    });
    expect(outlooks.manager.query).toHaveBeenCalledWith('SELECT pg_advisory_xact_lock(hashtext($1), $2)', ['life_year_outlooks', 7]);

    outlooks.repository.count.mockResolvedValue(LIFE_OUTLOOK_LIMIT);
    await expectApiError(service.set(7, 2027, { hope: 7 }), BadRequestException, 'LIFE_OUTLOOK_LIMIT_REACHED');
  });

  it('takes an outlook away once it holds neither a hope nor an intention, and does nothing when there was none', async () => {
    outlooks.repository.findOne.mockResolvedValueOnce({ id: 9 }).mockResolvedValueOnce(null);

    await expect(service.set(7, 2026, { hope: null, intention: null })).resolves.toEqual({ outlook: null });
    expect(outlooks.repository.delete).toHaveBeenCalledWith({ id: 9 });
    await expect(service.set(7, 2026, {})).resolves.toEqual({ outlook: null });
    expect(outlooks.repository.delete).toHaveBeenCalledTimes(1);
  });
});
