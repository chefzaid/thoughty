import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { expectApiError } from '@/common/errors/api-error.test-helpers';
import { LIFE_LOG_ITEM_LIMIT } from './dto';
import { LifeLogItemsService } from './life-log-items.service';
import { repositoryDouble } from './life.test-helpers';

const at = new Date('2026-12-05T09:00:00Z');
const tripsLog = (changes: object = {}) => ({ id: 4, areaId: 3, name: 'Trips', archivedAt: null, ...changes });
const fields = [
  { id: 31, logId: 4, name: 'Country', type: 'text', minValue: null, maxValue: null, unit: null, labels: [], position: 0 },
  { id: 32, logId: 4, name: 'Cost', type: 'money', minValue: '0', maxValue: null, unit: '€', labels: [], position: 1 },
];
const lisbon = (changes: object = {}) => ({ id: 120, logId: 4, title: 'Lisbon', status: 'done', occurredOn: '2024-05-10', endedOn: null, createdAt: at, updatedAt: at, ...changes });

describe('LifeLogItemsService', () => {
  let items: ReturnType<typeof repositoryDouble>;
  let logs: { findOwn: jest.Mock; fieldsOf: jest.Mock };
  let service: LifeLogItemsService;

  beforeEach(() => {
    items = repositoryDouble();
    logs = { findOwn: jest.fn().mockResolvedValue(tripsLog()), fieldsOf: jest.fn().mockResolvedValue(fields) };
    service = new LifeLogItemsService(items.repository as never, logs as never);
    Object.assign(items.queryBuilder, {
      orderBy: jest.fn().mockReturnThis(),
      addOrderBy: jest.fn().mockReturnThis(),
      getMany: jest.fn().mockResolvedValue([lisbon(), lisbon({ id: 121, title: 'Japan', status: 'wishlist', occurredOn: null })]),
    });
  });

  it('lists a log’s items with their values, read as numbers, words and days', async () => {
    items.repository.query.mockResolvedValue([
      { itemId: 120, fieldId: 31, numberValue: null, choiceValue: null, textValue: 'Portugal', dateValue: null },
      { itemId: 120, fieldId: 32, numberValue: '640.500000', choiceValue: null, textValue: null, dateValue: null },
      { itemId: 121, fieldId: 33, numberValue: null, choiceValue: 2, textValue: null, dateValue: null },
    ]);

    const listed = await service.list(7, 4);

    expect(logs.findOwn).toHaveBeenCalledWith(7, 4);
    expect(listed.items).toEqual([
      expect.objectContaining({ id: 120, values: [{ fieldId: 31, value: null, text: 'Portugal', date: null }, { fieldId: 32, value: 640.5, text: null, date: null }] }),
      expect.objectContaining({ id: 121, status: 'wishlist', occurredOn: null, values: [{ fieldId: 33, value: 2, text: null, date: null }] }),
    ]);
  });

  it('adds an item with its values under the log’s lock, up to the limit', async () => {
    const created = await service.create(7, 4, { title: 'Lisbon', occurredOn: '2024-05-10', values: [{ fieldId: 31, text: 'Portugal' }, { fieldId: 32, value: null }] });

    expect(created).toMatchObject({ title: 'Lisbon', status: 'done', occurredOn: '2024-05-10', endedOn: null });
    expect(items.manager.query).toHaveBeenCalledWith('SELECT pg_advisory_xact_lock(hashtext($1), $2)', ['life_log_items', 4]);
    expect(items.manager.query).toHaveBeenCalledWith(expect.stringContaining('INSERT INTO life_log_item_values'), [3, 31, null, null, 'Portugal', null]);
    expect(items.manager.query).toHaveBeenCalledWith('DELETE FROM life_log_item_values WHERE item_id = $1 AND field_id = $2', [3, 32]);
    items.repository.count.mockResolvedValueOnce(LIFE_LOG_ITEM_LIMIT);
    await expectApiError(service.create(7, 4, { title: 'More' }), BadRequestException, 'LIFE_LOG_ITEM_LIMIT_REACHED');
  });

  it('refuses a field of another log, a field sent twice, and an end without a start', async () => {
    await expectApiError(service.create(7, 4, { title: 'Bad', values: [{ fieldId: 99, text: 'x' }] }), NotFoundException, 'LIFE_LOG_FIELD_NOT_FOUND');
    await expectApiError(service.create(7, 4, { title: 'Bad', values: [{ fieldId: 31, text: 'x' }, { fieldId: 31, text: 'y' }] }), BadRequestException, 'VALIDATION_FAILED');
    await expectApiError(service.create(7, 4, { title: 'Bad', endedOn: '2024-01-01' }), BadRequestException, 'LIFE_DATES_INVALID');
    await expectApiError(service.create(7, 4, { title: 'Bad', values: [{ fieldId: 32, value: -3 }] }), BadRequestException, 'LIFE_LOG_VALUE_INVALID');
  });

  it('changes what is given and keeps the rest, in a log that is not archived', async () => {
    items.queryBuilder.getOne.mockResolvedValue(lisbon({ endedOn: '2024-05-14' }));

    const changed = await service.update(7, 120, { title: 'Lisbon and Porto', status: 'abandoned', values: [{ fieldId: 31, text: 'Portugal' }] });
    expect(changed).toMatchObject({ title: 'Lisbon and Porto', status: 'abandoned', occurredOn: '2024-05-10', endedOn: '2024-05-14' });
    await expect(service.update(7, 120, { occurredOn: null, endedOn: null })).resolves.toMatchObject({ occurredOn: null, endedOn: null });
    await expectApiError(service.update(7, 120, { occurredOn: '2024-06-01', endedOn: '2024-05-01' }), BadRequestException, 'LIFE_DATES_INVALID');

    logs.findOwn.mockResolvedValue(tripsLog({ archivedAt: at }));
    await expectApiError(service.update(7, 120, { title: 'Porto' }), ConflictException, 'LIFE_LOG_ARCHIVED');
    await expectApiError(service.create(7, 4, { title: 'Porto' }), ConflictException, 'LIFE_LOG_ARCHIVED');
    await expectApiError(service.delete(7, 120), ConflictException, 'LIFE_LOG_ARCHIVED');
    logs.findOwn.mockResolvedValue(tripsLog());
    await expect(service.delete(7, 120)).resolves.toEqual({ success: true });
    expect(items.repository.delete).toHaveBeenCalledWith({ id: 120 });

    items.queryBuilder.getOne.mockResolvedValue(null);
    await expectApiError(service.update(8, 120, { title: 'Mine' }), NotFoundException, 'LIFE_LOG_ITEM_NOT_FOUND');
  });
});
