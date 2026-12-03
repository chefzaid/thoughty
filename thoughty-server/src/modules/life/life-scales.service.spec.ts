import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { expectApiError } from '@/common/errors/api-error.test-helpers';
import { LIFE_SCALE_LIMIT } from './dto';
import { LifeScalesService } from './life-scales.service';
import { repositoryDouble } from './life.test-helpers';

describe('LifeScalesService', () => {
  const quality = () => ({ id: 2, userId: 7, name: 'Quality', minValue: 1, maxValue: 5, labels: [{ value: 5, label: 'Excellent' }] });
  let scales: ReturnType<typeof repositoryDouble>;
  let service: LifeScalesService;

  beforeEach(() => {
    scales = repositoryDouble();
    service = new LifeScalesService(scales.repository as never);
  });

  it('lists the writer’s presets by name, each with how many metrics use it', async () => {
    scales.repository.find.mockResolvedValue([quality(), { ...quality(), id: 5, name: 'Stress' }]);
    scales.repository.query.mockResolvedValue([{ scaleId: 2, count: 6 }]);

    await expect(service.list(7)).resolves.toEqual({
      scales: [expect.objectContaining({ id: 2, metricCount: 6 }), expect.objectContaining({ id: 5, metricCount: 0 })],
      limit: LIFE_SCALE_LIMIT,
    });
    expect(scales.repository.find).toHaveBeenCalledWith({ where: { userId: 7 }, order: { name: 'ASC', id: 'ASC' } });
  });

  it('adds a whole scale with its words in order, under the writer’s lock, up to the limit', async () => {
    const created = await service.create(7, { name: 'Quality', minValue: 1, maxValue: 5, labels: [{ value: 5, label: 'Excellent' }, { value: 1, label: 'Abysmal' }] });

    expect(created).toMatchObject({ name: 'Quality', minValue: 1, maxValue: 5, labels: [{ value: 1, label: 'Abysmal' }, { value: 5, label: 'Excellent' }], metricCount: 0 });
    expect(scales.manager.query).toHaveBeenCalledWith('SELECT pg_advisory_xact_lock(hashtext($1), $2)', ['life_scales', 7]);
    await expectApiError(service.create(7, { name: 'Upside down', minValue: 5, maxValue: 1, labels: [] }), BadRequestException, 'LIFE_METRIC_SCALE_INVALID');
    await expectApiError(service.create(7, { name: 'Off', minValue: 1, maxValue: 5, labels: [{ value: 6, label: 'Too far' }] }), BadRequestException, 'LIFE_METRIC_SCALE_INVALID');
    scales.repository.count.mockResolvedValue(LIFE_SCALE_LIMIT);
    await expectApiError(service.create(7, { name: 'More', minValue: 1, maxValue: 5, labels: [] }), BadRequestException, 'LIFE_SCALE_LIMIT_REACHED');
    scales.repository.count.mockResolvedValue(0);
    scales.repository.save.mockRejectedValueOnce(Object.assign(new Error('duplicate'), { code: '23505' }));
    await expectApiError(service.create(7, { name: 'quality', minValue: 1, maxValue: 5, labels: [] }), ConflictException, 'LIFE_SCALE_NAME_TAKEN');
  });

  it('changes a preset and every rating that uses it, refusing a range that leaves out one of their values', async () => {
    scales.repository.findOne.mockImplementation(async () => quality());
    scales.manager.query.mockResolvedValue([{ outside: 0 }]);

    const changed = await service.update(7, 2, { maxValue: 10, labels: [{ value: 10, label: 'Best' }] });

    expect(changed).toMatchObject({ name: 'Quality', minValue: 1, maxValue: 10, labels: [{ value: 10, label: 'Best' }] });
    expect(scales.manager.query).toHaveBeenCalledWith(expect.stringContaining('WHERE m.scale_id = $1'), [2, 1, 10]);
    expect(scales.manager.query).toHaveBeenCalledWith(
      expect.stringContaining('UPDATE life_metrics SET min_value = $2, max_value = $3, labels = $4::jsonb'),
      [2, 1, 10, JSON.stringify([{ value: 10, label: 'Best' }])],
    );

    scales.manager.query.mockResolvedValueOnce([{ outside: 3 }]);
    await expectApiError(service.update(7, 2, { maxValue: 3, labels: [] }), ConflictException, 'LIFE_METRIC_VALUES_OUT_OF_RANGE');
    // Renaming alone keeps the scale and words
    await expect(service.update(7, 2, { name: 'Quality of life' })).resolves.toMatchObject({ name: 'Quality of life', maxValue: 5 });
  });

  it('finds and deletes only the writer’s own presets', async () => {
    scales.repository.findOne.mockResolvedValue(null);
    await expectApiError(service.update(8, 2, { name: 'Mine' }), NotFoundException, 'LIFE_SCALE_NOT_FOUND');
    expect(scales.repository.findOne).toHaveBeenCalledWith({ where: { id: 2, userId: 8 } });

    await expect(service.delete(7, 2)).resolves.toEqual({ success: true });
    expect(scales.repository.delete).toHaveBeenCalledWith({ id: 2, userId: 7 });
    scales.repository.delete.mockResolvedValue({ affected: 0 });
    await expectApiError(service.delete(8, 2), NotFoundException, 'LIFE_SCALE_NOT_FOUND');
  });
});
