import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { expectApiError } from '@/common/errors/api-error.test-helpers';
import { LIFE_AREA_LIMIT, LIFE_SUB_AREA_LIMIT } from './dto';
import { LifeAreasService } from './life-areas.service';
import { healthArea, repositoryDouble } from './life.test-helpers';

describe('LifeAreasService', () => {
  let areas: ReturnType<typeof repositoryDouble>;
  let subAreas: ReturnType<typeof repositoryDouble>;
  let service: LifeAreasService;

  beforeEach(() => {
    areas = repositoryDouble();
    subAreas = repositoryDouble();
    areas.manager.getRepository.mockImplementation((entity: { name: string }) => (entity.name === 'LifeSubArea' ? subAreas.repository : areas.repository));
    service = new LifeAreasService(areas.repository as never, subAreas.repository as never);
  });

  it('lists the writer’s areas in their order, each with the metrics it still tracks', async () => {
    areas.repository.find.mockResolvedValue([healthArea(), healthArea({ id: 4, name: 'Work', position: 1, archivedAt: new Date() })]);
    areas.repository.query.mockResolvedValue([{ areaId: 3, count: 2 }]);

    const { areas: listed, limit } = await service.list(7);

    expect(limit).toBe(LIFE_AREA_LIMIT);
    expect(listed.map((area) => [area.name, area.archived, area.metricCount])).toEqual([['Health', false, 2], ['Work', true, 0]]);
    expect(areas.repository.find).toHaveBeenCalledWith({ where: { userId: 7 }, order: { position: 'ASC', id: 'ASC' } });
  });

  it('links an area to one of the writer’s own diaries and to tags, and lets them go', async () => {
    const diaries = { exists: jest.fn().mockResolvedValue(true) };
    areas.repository.manager.getRepository.mockImplementation((entity: { name: string }) => (entity.name === 'Diary' ? diaries : areas.repository));
    await expect(service.create(7, { name: 'Health', diaryId: 4, tags: ['sport'] })).resolves.toMatchObject({ diaryId: 4, tags: ['sport'] });
    expect(diaries.exists).toHaveBeenCalledWith({ where: { id: 4, userId: 7 } });

    areas.repository.findOne.mockResolvedValueOnce(healthArea({ diaryId: 4, tags: ['sport'] }));
    await expect(service.update(7, 3, { diaryId: null, tags: [] })).resolves.toMatchObject({ diaryId: null, tags: [] });
    areas.repository.findOne.mockResolvedValueOnce(healthArea());
    await expect(service.update(7, 3, { name: 'Body' })).resolves.toMatchObject({ diaryId: null, tags: [] });

    diaries.exists.mockResolvedValue(false);
    await expectApiError(service.create(7, { name: 'Health', diaryId: 9 }), NotFoundException, 'DIARY_NOT_FOUND');
    areas.repository.findOne.mockResolvedValueOnce(healthArea());
    await expectApiError(service.update(7, 3, { diaryId: 9 }), NotFoundException, 'DIARY_NOT_FOUND');
  });

  it('tracks an area between dates, typed or from a life era, and lets the era go when dates are typed', async () => {
    const created = await service.create(7, { name: 'Company X', startsOn: '2019-03-01', endsOn: '2021-08-31' });
    expect(created).toMatchObject({ startsOn: '2019-03-01', endsOn: '2021-08-31', eraId: null });

    areas.repository.findOne
      .mockResolvedValueOnce(healthArea({ startsOn: '2019-03-01', endsOn: null, eraId: 4 }))
      .mockResolvedValueOnce(healthArea({ startsOn: '2019-03-01', endsOn: null, eraId: 4 }));
    await expect(service.update(7, 3, { name: 'Health' })).resolves.toMatchObject({ startsOn: '2019-03-01', eraId: 4 });
    await expect(service.update(7, 3, { endsOn: '2025-12-31' })).resolves.toMatchObject({ startsOn: '2019-03-01', endsOn: '2025-12-31', eraId: null });
    areas.repository.findOne.mockResolvedValueOnce(healthArea());
    await expectApiError(service.update(7, 3, { startsOn: '2026-01-02', endsOn: '2026-01-01' }), BadRequestException, 'LIFE_DATES_INVALID');
  });

  it('answers another writer’s area as not found', async () => {
    areas.repository.findOne.mockResolvedValue(null);
    await expectApiError(service.findOwn(8, 3), NotFoundException, 'LIFE_AREA_NOT_FOUND');
    areas.repository.delete.mockResolvedValue({ affected: 0 });
    await expectApiError(service.delete(8, 3), NotFoundException, 'LIFE_AREA_NOT_FOUND');
  });

  it('deletes an area unless another area’s formula reads its metrics or its logs feed another area’s metric', async () => {
    areas.repository.findOne.mockResolvedValue(healthArea());
    areas.repository.query.mockResolvedValueOnce([{ name: 'Net worth' }]);
    await expectApiError(service.delete(7, 3), ConflictException, 'LIFE_METRIC_USED_IN_FORMULA');
    expect(areas.repository.delete).not.toHaveBeenCalled();
    areas.repository.query.mockResolvedValueOnce([]).mockResolvedValueOnce([]);
    await expect(service.delete(7, 3)).resolves.toEqual({ success: true });
    expect(areas.repository.query).toHaveBeenCalledWith(expect.stringContaining('f.area_id <> $1'), [3]);
  });

  it('adds an area last, under the writer’s lock, up to the limit', async () => {
    const created = await service.create(7, { name: 'Health' });

    expect(created).toMatchObject({ name: 'Health', icon: null, position: 2, sensitive: false, archived: false, metricCount: 0 });
    expect(areas.manager.query).toHaveBeenCalledWith('SELECT pg_advisory_xact_lock(hashtext($1), $2)', ['life_areas', 7]);

    const sensitive = await service.create(7, { name: 'Finances', sensitive: true });
    expect(sensitive).toMatchObject({ name: 'Finances', sensitive: true });
    areas.repository.findOne.mockResolvedValueOnce(healthArea({ sensitive: true }));
    await expect(service.update(7, 3, { sensitive: false })).resolves.toMatchObject({ sensitive: false });

    areas.repository.count.mockResolvedValue(LIFE_AREA_LIMIT);
    await expectApiError(service.create(7, { name: 'More' }), BadRequestException, 'LIFE_AREA_LIMIT_REACHED');
  });

  it('turns a name another area has into a conflict', async () => {
    areas.repository.save.mockRejectedValue(Object.assign(new Error('duplicate'), { code: '23505' }));
    await expectApiError(service.create(7, { name: 'health' }), ConflictException, 'LIFE_AREA_NAME_TAKEN');
    areas.repository.save.mockRejectedValue(new Error('down'));
    await expect(service.create(7, { name: 'Other' })).rejects.toThrow('down');
  });

  it('changes what is given, archives and brings back, keeping the first archive time', async () => {
    const archivedAt = new Date('2026-01-01T00:00:00Z');
    areas.repository.findOne.mockResolvedValue(healthArea());
    const archived = await service.update(7, 3, { name: 'Body', icon: null, color: null, description: 'Sleep', archived: true });
    expect(archived).toMatchObject({ name: 'Body', icon: null, color: null, description: 'Sleep', archived: true });

    areas.repository.findOne.mockResolvedValue(healthArea({ archivedAt }));
    await service.update(7, 3, { archived: true });
    expect(areas.repository.save).toHaveBeenLastCalledWith(expect.objectContaining({ archivedAt }));
    await expect(service.update(7, 3, { archived: false })).resolves.toMatchObject({ archived: false });
  });

  it('reorders every area at once, and refuses a partial or repeated order', async () => {
    areas.repository.find.mockResolvedValue([{ id: 3 }, { id: 4 }]);
    await service.reorder(7, [4, 3]);
    expect(areas.manager.query).toHaveBeenCalledWith(expect.stringContaining('UPDATE life_areas AS item SET position = ordered.position - 1'), [[4, 3]]);

    await expectApiError(service.reorder(7, [4]), BadRequestException, 'LIFE_ORDER_INVALID');
    await expectApiError(service.reorder(7, [4, 4]), BadRequestException, 'LIFE_ORDER_INVALID');
    await expectApiError(service.reorder(7, [4, 9]), BadRequestException, 'LIFE_ORDER_INVALID');
  });

  it('describes an area with its sub-areas in order', async () => {
    areas.repository.findOne.mockResolvedValue(healthArea());
    subAreas.repository.find.mockResolvedValue([{ id: 1, areaId: 3, name: 'Sleep', position: 0 }]);

    await expect(service.describe(7, 3)).resolves.toMatchObject({ area: { id: 3 }, subAreas: [{ id: 1, areaId: 3, name: 'Sleep', position: 0 }] });
  });

  it('adds, renames and deletes sub-areas of the writer’s own areas, up to the limit, one name each', async () => {
    areas.repository.findOne.mockResolvedValue(healthArea());
    await expect(service.createSubArea(7, 3, { name: 'Sleep' })).resolves.toMatchObject({ areaId: 3, name: 'Sleep', position: 2 });
    subAreas.repository.count.mockResolvedValue(LIFE_SUB_AREA_LIMIT);
    await expectApiError(service.createSubArea(7, 3, { name: 'More' }), BadRequestException, 'LIFE_SUB_AREA_LIMIT_REACHED');

    subAreas.queryBuilder.getOne.mockResolvedValue({ id: 1, areaId: 3, name: 'Sleep', position: 0 });
    await expect(service.updateSubArea(7, 1, { name: 'Rest' })).resolves.toMatchObject({ name: 'Rest' });
    expect(subAreas.queryBuilder.where).toHaveBeenCalledWith('subArea.id = :id AND area.user_id = :userId', { id: 1, userId: 7 });
    subAreas.repository.save.mockRejectedValue(Object.assign(new Error('duplicate'), { code: '23505' }));
    await expectApiError(service.updateSubArea(7, 1, { name: 'Food' }), ConflictException, 'LIFE_SUB_AREA_NAME_TAKEN');
    await expect(service.deleteSubArea(7, 1)).resolves.toEqual({ success: true });
    expect(subAreas.repository.delete).toHaveBeenCalledWith({ id: 1 });

    subAreas.queryBuilder.getOne.mockResolvedValue(null);
    await expectApiError(service.deleteSubArea(8, 1), NotFoundException, 'LIFE_SUB_AREA_NOT_FOUND');
  });
});
