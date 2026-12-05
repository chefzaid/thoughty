import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import type { DataSource } from 'typeorm';
import { expectApiError } from '@/common/errors/api-error.test-helpers';
import {
  createPostgresTestDatabase,
  describePostgres,
  POSTGRES_SETUP_TIMEOUT_MS,
  type PostgresTestDatabase,
} from '@/database/postgres-test-database.test-helpers';
import { LifeArea, LifeLog, LifeLogField, LifeLogItem, LifeSubArea, User } from '@/database/entities';
import { collectLifeErpForDownload } from './life-download';
import { LifeAreasService } from './life-areas.service';
import { LifeLogItemsService } from './life-log-items.service';
import { LifeLogsService } from './life-logs.service';

describePostgres('PostgreSQL Life ERP logs', () => {
  let database: PostgresTestDatabase;
  let dataSource: DataSource;
  let areas: LifeAreasService;
  let logs: LifeLogsService;
  let items: LifeLogItemsService;
  let writerId: number;
  let otherId: number;

  beforeAll(async () => {
    database = await createPostgresTestDatabase();
    dataSource = database.dataSource;
    areas = new LifeAreasService(dataSource.getRepository(LifeArea), dataSource.getRepository(LifeSubArea));
    logs = new LifeLogsService(dataSource.getRepository(LifeLog), dataSource.getRepository(LifeLogField), areas);
    items = new LifeLogItemsService(dataSource.getRepository(LifeLogItem), logs);
  }, POSTGRES_SETUP_TIMEOUT_MS);
  afterAll(async () => { await database?.drop(); });

  beforeEach(async () => {
    await dataSource.query('TRUNCATE users RESTART IDENTITY CASCADE');
    const users = dataSource.getRepository(User);
    writerId = (await users.save({ username: 'writer', email: 'writer@example.com' })).id;
    otherId = (await users.save({ username: 'other', email: 'other@example.com' })).id;
  });

  const tripsLog = async () => {
    const travels = await areas.create(writerId, { name: 'Travels' });
    const trips = await logs.create(writerId, travels.id, {
      name: 'Trips',
      icon: '✈️',
      fields: [
        { name: 'Country', type: 'text' },
        { name: 'With', type: 'choice', labels: [{ value: 1, label: 'Solo' }, { value: 2, label: 'Friends' }] },
        { name: 'Expenses', type: 'money', unit: '€', minValue: 0 },
        { name: 'Rating', type: 'rating' },
        { name: 'Booked on', type: 'date' },
        { name: 'Photos', type: 'link' },
      ],
    });
    return { travels, trips, field: (name: string) => trips.fields.find((field) => field.name === name)!.id };
  };

  it('keeps a log with its typed fields, and items filling them, each value in its own column', async () => {
    const { travels, trips, field } = await tripsLog();
    expect(trips.fields.map((item) => [item.name, item.type, item.position, item.minValue, item.maxValue, item.unit])).toEqual([
      ['Country', 'text', 0, null, null, null],
      ['With', 'choice', 1, null, null, null],
      ['Expenses', 'money', 2, 0, null, '€'],
      ['Rating', 'rating', 3, 1, 5, null],
      ['Booked on', 'date', 4, null, null, null],
      ['Photos', 'link', 5, null, null, null],
    ]);

    const lisbon = await items.create(writerId, trips.id, {
      title: 'Lisbon',
      occurredOn: '2024-05-10',
      endedOn: '2024-05-14',
      values: [
        { fieldId: field('Country'), text: 'Portugal' },
        { fieldId: field('With'), value: 2 },
        { fieldId: field('Expenses'), value: 640.5 },
        { fieldId: field('Rating'), value: 5 },
        { fieldId: field('Booked on'), date: '2024-02-01' },
        { fieldId: field('Photos'), text: 'https://photos.example.com/lisbon' },
      ],
    });
    expect(lisbon).toMatchObject({ title: 'Lisbon', status: 'done', occurredOn: '2024-05-10', endedOn: '2024-05-14' });
    expect(lisbon.values).toEqual([
      { fieldId: field('Country'), value: null, text: 'Portugal', date: null },
      { fieldId: field('With'), value: 2, text: null, date: null },
      { fieldId: field('Expenses'), value: 640.5, text: null, date: null },
      { fieldId: field('Rating'), value: 5, text: null, date: null },
      { fieldId: field('Booked on'), value: null, text: null, date: '2024-02-01' },
      { fieldId: field('Photos'), value: null, text: 'https://photos.example.com/lisbon', date: null },
    ]);
    const [stored] = (await dataSource.query('SELECT choice_value, number_value FROM life_log_item_values WHERE field_id = $1', [field('With')])) as { choice_value: number; number_value: string | null }[];
    expect(stored).toEqual({ choice_value: 2, number_value: null });

    // A wish without a day, then ticked off once it happened
    const japan = await items.create(writerId, trips.id, { title: 'Japan', status: 'wishlist' });
    await items.create(writerId, trips.id, { title: 'Berlin', occurredOn: '2025-03-01' });
    expect((await items.list(writerId, trips.id)).items.map((item) => item.title)).toEqual(['Berlin', 'Lisbon', 'Japan']);
    const done = await items.update(writerId, japan.id, { status: 'done', occurredOn: '2026-04-02', values: [{ fieldId: field('Rating'), value: 4 }] });
    expect(done).toMatchObject({ status: 'done', occurredOn: '2026-04-02', values: [{ fieldId: field('Rating'), value: 4, text: null, date: null }] });

    // Values sent replace those fields' only; one sent empty is cleared
    const edited = await items.update(writerId, lisbon.id, { values: [{ fieldId: field('Country'), text: null }, { fieldId: field('Rating'), value: 4 }] });
    expect(edited.values.map((value) => value.fieldId)).toEqual([field('With'), field('Expenses'), field('Rating'), field('Booked on'), field('Photos')]);
    expect(edited.values.find((value) => value.fieldId === field('Rating'))?.value).toBe(4);

    const listed = await logs.list(writerId, travels.id);
    expect(listed.logs).toEqual([expect.objectContaining({ name: 'Trips', icon: '✈️', itemCount: 3, archived: false })]);
    expect(listed.limits).toEqual({ logs: 20, fields: 30, items: 5000 });

    const [download] = await collectLifeErpForDownload(dataSource, writerId);
    const [trip] = download.logs as { name: string; fields: unknown[]; items: { title: string; values: { text: string | null; date: string | null; value: string | null }[] }[] }[];
    expect(trip.name).toBe('Trips');
    expect(trip.fields).toHaveLength(6);
    expect(trip.items.map((item) => item.title)).toEqual(['Lisbon', 'Berlin', 'Japan']);
    expect(trip.items[0].values).toEqual(expect.arrayContaining([expect.objectContaining({ date: '2024-02-01' }), expect.objectContaining({ text: 'https://photos.example.com/lisbon' })]));
  });

  it('refuses values the fields do not take, and dates that do not work', async () => {
    const { trips, field } = await tripsLog();
    const invalid = (values: { fieldId: number; value?: number; text?: string; date?: string }[]) =>
      expectApiError(items.create(writerId, trips.id, { title: 'Bad', values }), BadRequestException, 'LIFE_LOG_VALUE_INVALID');
    await invalid([{ fieldId: field('With'), value: 3 }]);
    await invalid([{ fieldId: field('Expenses'), value: -1 }]);
    await invalid([{ fieldId: field('Rating'), value: 4.5 }]);
    await invalid([{ fieldId: field('Country'), value: 4 }]);
    await invalid([{ fieldId: field('Photos'), text: 'javascript:alert(1)' }]);
    await invalid([{ fieldId: field('Booked on'), date: '1850-01-01' }]);
    await invalid([{ fieldId: field('Rating'), value: 4, text: 'four' }]);
    await expectApiError(items.create(writerId, trips.id, { title: 'Bad', values: [{ fieldId: field('Rating'), value: 4 }, { fieldId: field('Rating'), value: 3 }] }), BadRequestException, 'VALIDATION_FAILED');
    await expectApiError(items.create(writerId, trips.id, { title: 'Bad', endedOn: '2024-01-01' }), BadRequestException, 'LIFE_DATES_INVALID');
    await expectApiError(items.create(writerId, trips.id, { title: 'Bad', occurredOn: '2024-02-01', endedOn: '2024-01-01' }), BadRequestException, 'LIFE_DATES_INVALID');
    expect((await items.list(writerId, trips.id)).items).toEqual([]);

    // A field of another log is not this log's
    const other = await logs.create(writerId, trips.areaId, { name: 'Books', fields: [{ name: 'Author', type: 'text' }] });
    await expectApiError(items.create(writerId, trips.id, { title: 'Bad', values: [{ fieldId: other.fields[0].id, text: 'Le Guin' }] }), NotFoundException, 'LIFE_LOG_FIELD_NOT_FOUND');
  });

  it('keeps a field’s type once items fill it, and its range and options while they hold its values', async () => {
    const { trips, field } = await tripsLog();
    await items.create(writerId, trips.id, { title: 'Lisbon', values: [{ fieldId: field('With'), value: 2 }, { fieldId: field('Expenses'), value: 640 }] });

    await expectApiError(logs.updateField(writerId, field('With'), { type: 'text' }), ConflictException, 'LIFE_LOG_FIELD_HAS_VALUES');
    await expectApiError(logs.updateField(writerId, field('With'), { labels: [{ value: 1, label: 'Solo' }, { value: 3, label: 'Family' }] }), ConflictException, 'LIFE_METRIC_VALUES_OUT_OF_RANGE');
    await expectApiError(logs.updateField(writerId, field('Expenses'), { maxValue: 100 }), ConflictException, 'LIFE_METRIC_VALUES_OUT_OF_RANGE');
    const renamed = await logs.updateField(writerId, field('With'), { name: 'Company', labels: [{ value: 1, label: 'Alone' }, { value: 2, label: 'Friends' }, { value: 3, label: 'Family' }] });
    expect(renamed).toMatchObject({ name: 'Company', type: 'choice', labels: [{ value: 1, label: 'Alone' }, { value: 2, label: 'Friends' }, { value: 3, label: 'Family' }] });
    // An empty field changes type freely
    await expect(logs.updateField(writerId, field('Country'), { type: 'rating', minValue: 1, maxValue: 10 })).resolves.toMatchObject({ type: 'rating', minValue: 1, maxValue: 10 });
    await expectApiError(logs.updateField(writerId, field('Photos'), { unit: 'px' }), BadRequestException, 'LIFE_METRIC_SCALE_INVALID');
    await expectApiError(logs.updateField(writerId, field('Rating'), { name: 'expenses' }), ConflictException, 'LIFE_LOG_FIELD_NAME_TAKEN');

    const added = await logs.createField(writerId, trips.id, { name: 'Region', type: 'choice', labels: [{ value: 1, label: 'Europe' }, { value: 2, label: 'Asia' }] });
    expect(added.position).toBe(6);
    await logs.deleteField(writerId, field('Expenses'));
    expect((await items.list(writerId, trips.id)).items[0].values.map((value) => value.fieldId)).toEqual([field('With')]);
  });

  it('keeps an archived log’s items as they are, and each writer’s logs their own', async () => {
    const { travels, trips } = await tripsLog();
    const lisbon = await items.create(writerId, trips.id, { title: 'Lisbon' });
    await expectApiError(logs.create(writerId, travels.id, { name: 'trips' }), ConflictException, 'LIFE_LOG_NAME_TAKEN');
    await expectApiError(logs.create(writerId, travels.id, { name: 'Twice', fields: [{ name: 'A', type: 'text' }, { name: 'a', type: 'text' }] }), ConflictException, 'LIFE_LOG_FIELD_NAME_TAKEN');

    const archived = await logs.update(writerId, trips.id, { archived: true, name: 'Old trips' });
    expect(archived).toMatchObject({ archived: true, name: 'Old trips', itemCount: 1 });
    await expectApiError(items.create(writerId, trips.id, { title: 'Porto' }), ConflictException, 'LIFE_LOG_ARCHIVED');
    await expectApiError(items.update(writerId, lisbon.id, { title: 'Porto' }), ConflictException, 'LIFE_LOG_ARCHIVED');
    await expectApiError(items.delete(writerId, lisbon.id), ConflictException, 'LIFE_LOG_ARCHIVED');
    await logs.update(writerId, trips.id, { archived: false });

    await expectApiError(logs.list(otherId, travels.id), NotFoundException, 'LIFE_AREA_NOT_FOUND');
    await expectApiError(items.list(otherId, trips.id), NotFoundException, 'LIFE_LOG_NOT_FOUND');
    await expectApiError(items.update(otherId, lisbon.id, { title: 'Mine' }), NotFoundException, 'LIFE_LOG_ITEM_NOT_FOUND');
    await expectApiError(logs.updateField(otherId, trips.fields[0].id, { name: 'Mine' }), NotFoundException, 'LIFE_LOG_FIELD_NOT_FOUND');

    await items.delete(writerId, lisbon.id);
    await logs.delete(writerId, trips.id);
    expect((await logs.list(writerId, travels.id)).logs).toEqual([]);
    // Deleting the area takes its logs, fields and items with it
    const books = await logs.create(writerId, travels.id, { name: 'Books', fields: [{ name: 'Author', type: 'text' }] });
    await items.create(writerId, books.id, { title: 'Dune', values: [{ fieldId: books.fields[0].id, text: 'Herbert' }] });
    await areas.delete(writerId, travels.id);
    const [left] = (await dataSource.query(
      'SELECT (SELECT COUNT(*) FROM life_logs)::int AS logs, (SELECT COUNT(*) FROM life_log_fields)::int AS fields, (SELECT COUNT(*) FROM life_log_items)::int AS items, (SELECT COUNT(*) FROM life_log_item_values)::int AS "values"',
    )) as Record<string, number>[];
    expect(left).toEqual({ logs: 0, fields: 0, items: 0, values: 0 });
  });
});
