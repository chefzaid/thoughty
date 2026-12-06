import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { expectApiError } from '@/common/errors/api-error.test-helpers';
import { LIFE_LOG_FIELD_LIMIT, LIFE_LOG_LIMIT } from './dto';
import { LifeLogsService } from './life-logs.service';
import { healthArea, repositoryDouble } from './life.test-helpers';

const at = new Date('2026-12-05T09:00:00Z');
const tripsLog = (changes: object = {}) => ({ id: 4, areaId: 3, name: 'Trips', icon: '✈️', position: 0, archivedAt: null, createdAt: at, updatedAt: at, ...changes });
const countryField = (changes: object = {}) => ({ id: 31, logId: 4, name: 'Country', type: 'text', minValue: null, maxValue: null, unit: null, labels: [], position: 0, ...changes });

describe('LifeLogsService', () => {
  let logs: ReturnType<typeof repositoryDouble>;
  let fields: ReturnType<typeof repositoryDouble>;
  let areas: { findOwn: jest.Mock };
  let service: LifeLogsService;

  beforeEach(() => {
    logs = repositoryDouble();
    fields = repositoryDouble();
    areas = { findOwn: jest.fn().mockResolvedValue(healthArea()) };
    service = new LifeLogsService(logs.repository as never, fields.repository as never, areas as never);
    (fields.queryBuilder as Record<string, jest.Mock>).orderBy = jest.fn().mockReturnThis();
    (fields.queryBuilder as Record<string, jest.Mock>).addOrderBy = jest.fn().mockReturnThis();
    (fields.queryBuilder as Record<string, jest.Mock>).getMany = jest.fn().mockResolvedValue([]);
  });

  it('lists an area’s logs with their fields, item counts and limits', async () => {
    logs.repository.find.mockResolvedValue([tripsLog(), tripsLog({ id: 5, name: 'Books', archivedAt: at })]);
    (fields.queryBuilder as Record<string, jest.Mock>).getMany.mockResolvedValue([countryField()]);
    logs.repository.query.mockResolvedValue([{ logId: 4, count: 12 }]);

    const listed = await service.list(7, 3);

    expect(areas.findOwn).toHaveBeenCalledWith(7, 3);
    expect(listed.logs).toEqual([
      expect.objectContaining({ id: 4, itemCount: 12, archived: false, fields: [expect.objectContaining({ id: 31, name: 'Country', type: 'text', labels: [] })] }),
      expect.objectContaining({ id: 5, itemCount: 0, archived: true, fields: [] }),
    ]);
    expect(listed.limits).toEqual({ logs: LIFE_LOG_LIMIT, fields: LIFE_LOG_FIELD_LIMIT, items: 5000 });
    logs.repository.find.mockResolvedValue([]);
    await expect(service.list(7, 3)).resolves.toMatchObject({ logs: [] });
  });

  it('adds a log with its fields under the area’s lock, up to the limit, refusing two fields of one name', async () => {
    logs.repository.save.mockImplementation((async (value: object) => (Array.isArray(value) ? value.map((row: object, id) => ({ id, ...row })) : { id: 4, ...value })) as never);
    const created = await service.create(7, 3, { name: 'Trips', fields: [{ name: 'Country', type: 'text' }, { name: 'Cost', type: 'money', unit: '€' }] });

    expect(created).toMatchObject({ name: 'Trips', icon: null, itemCount: 0, archived: false });
    expect(logs.manager.query).toHaveBeenCalledWith('SELECT pg_advisory_xact_lock(hashtext($1), $2)', ['life_logs', 3]);
    expect(logs.repository.save).toHaveBeenCalledWith([
      expect.objectContaining({ name: 'Country', type: 'text', position: 0 }),
      expect.objectContaining({ name: 'Cost', type: 'money', unit: '€', position: 1 }),
    ]);
    await expectApiError(service.create(7, 3, { name: 'Twice', fields: [{ name: 'A', type: 'text' }, { name: 'a', type: 'date' }] }), ConflictException, 'LIFE_LOG_FIELD_NAME_TAKEN');
    logs.repository.count.mockResolvedValueOnce(LIFE_LOG_LIMIT);
    await expectApiError(service.create(7, 3, { name: 'More' }), BadRequestException, 'LIFE_LOG_LIMIT_REACHED');
    logs.repository.save.mockRejectedValueOnce(Object.assign(new Error('duplicate'), { code: '23505' }));
    await expectApiError(service.create(7, 3, { name: 'trips' }), ConflictException, 'LIFE_LOG_NAME_TAKEN');
  });

  it('renames, archives and deletes the writer’s own log only', async () => {
    logs.queryBuilder.getOne.mockResolvedValue(tripsLog());
    await expect(service.update(7, 4, { name: 'Journeys', icon: null, archived: true })).resolves.toMatchObject({ name: 'Journeys', icon: null, archived: true });
    logs.queryBuilder.getOne.mockResolvedValue(tripsLog({ archivedAt: at }));
    await expect(service.update(7, 4, { archived: false })).resolves.toMatchObject({ archived: false });
    await expect(service.delete(7, 4)).resolves.toEqual({ success: true });
    expect(logs.repository.delete).toHaveBeenCalledWith({ id: 4 });
    logs.queryBuilder.getOne.mockResolvedValue(null);
    await expectApiError(service.update(8, 4, { name: 'Mine' }), NotFoundException, 'LIFE_LOG_NOT_FOUND');
  });

  it('lists every log of the writer’s, by area, for metrics of any area to read', async () => {
    const builder = logs.queryBuilder as Record<string, jest.Mock>;
    builder.orderBy = jest.fn().mockReturnThis();
    builder.addOrderBy = jest.fn().mockReturnThis();
    builder.getMany = jest.fn().mockResolvedValue([tripsLog()]);
    logs.repository.query.mockResolvedValue([{ logId: 4, count: 3 }]);

    await expect(service.listAll(7)).resolves.toEqual([expect.objectContaining({ id: 4, areaId: 3, itemCount: 3, fields: [] })]);
    expect(builder.where).toHaveBeenCalledWith('area.user_id = :userId', { userId: 7 });
  });

  it('keeps a log or a field that feeds a metric, and a summed field a number or an amount', async () => {
    logs.queryBuilder.getOne.mockResolvedValue(tripsLog());
    logs.repository.query.mockResolvedValueOnce([{ name: 'Travels' }]);
    await expectApiError(service.delete(7, 4), ConflictException, 'LIFE_LOG_FEEDS_METRIC');
    expect(logs.repository.delete).not.toHaveBeenCalled();

    fields.queryBuilder.getOne.mockResolvedValue(countryField({ type: 'money', unit: '€' }));
    fields.repository.query.mockResolvedValueOnce([{ name: 'Travels' }]);
    await expectApiError(service.deleteField(7, 31), ConflictException, 'LIFE_LOG_FEEDS_METRIC');
    logs.repository.query.mockResolvedValueOnce([]);
    fields.repository.query.mockResolvedValueOnce([{ name: 'Travels' }]);
    await expectApiError(service.updateField(7, 31, { type: 'text', unit: null }), ConflictException, 'LIFE_LOG_FEEDS_METRIC');
    // Another number stays fine to sum
    logs.repository.query.mockResolvedValueOnce([]);
    fields.repository.query.mockClear();
    await expect(service.updateField(7, 31, { type: 'number', unit: 'km' })).resolves.toMatchObject({ type: 'number' });
    expect(fields.repository.query).not.toHaveBeenCalled();
  });

  it('adds a field last, up to the log’s limit', async () => {
    logs.queryBuilder.getOne.mockResolvedValue(tripsLog());
    await expect(service.createField(7, 4, { name: 'Rating', type: 'rating' })).resolves.toMatchObject({ name: 'Rating', type: 'rating', minValue: 1, maxValue: 5, position: 2 });
    expect(logs.manager.query).toHaveBeenCalledWith('SELECT pg_advisory_xact_lock(hashtext($1), $2)', ['life_log_fields', 4]);
    logs.repository.count.mockResolvedValueOnce(LIFE_LOG_FIELD_LIMIT);
    await expectApiError(service.createField(7, 4, { name: 'More', type: 'text' }), BadRequestException, 'LIFE_LOG_FIELD_LIMIT_REACHED');
  });

  it('keeps a filled field’s type, and its range and options while they hold its values', async () => {
    fields.queryBuilder.getOne.mockResolvedValue(countryField({ type: 'choice', labels: [{ value: 1, label: 'Solo' }, { value: 2, label: 'Friends' }] }));
    logs.repository.query.mockResolvedValue([{ '?column?': 1 }]);
    await expectApiError(service.updateField(7, 31, { type: 'text' }), ConflictException, 'LIFE_LOG_FIELD_HAS_VALUES');
    logs.repository.query.mockResolvedValueOnce([{}]).mockResolvedValueOnce([{ outside: 2 }]);
    await expectApiError(service.updateField(7, 31, { labels: [{ value: 1, label: 'Solo' }, { value: 3, label: 'Family' }] }), ConflictException, 'LIFE_METRIC_VALUES_OUT_OF_RANGE');
    logs.repository.query.mockResolvedValueOnce([{}]).mockResolvedValueOnce([{ outside: 0 }]);
    await expect(service.updateField(7, 31, { name: 'Company' })).resolves.toMatchObject({ name: 'Company', type: 'choice' });

    // An empty field changes type freely
    fields.queryBuilder.getOne.mockResolvedValue(countryField());
    logs.repository.query.mockResolvedValueOnce([]);
    await expect(service.updateField(7, 31, { type: 'money', unit: '$' })).resolves.toMatchObject({ type: 'money', unit: '$' });
    fields.repository.save.mockRejectedValueOnce(Object.assign(new Error('duplicate'), { code: '23505' }));
    logs.repository.query.mockResolvedValueOnce([]);
    await expectApiError(service.updateField(7, 31, { name: 'Taken' }), ConflictException, 'LIFE_LOG_FIELD_NAME_TAKEN');

    await expect(service.deleteField(7, 31)).resolves.toEqual({ success: true });
    fields.queryBuilder.getOne.mockResolvedValue(null);
    await expectApiError(service.deleteField(8, 31), NotFoundException, 'LIFE_LOG_FIELD_NOT_FOUND');
  });
});
