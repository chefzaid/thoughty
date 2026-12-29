import type { DataSource } from 'typeorm';
import {
  createPostgresTestDatabase,
  describePostgres,
  POSTGRES_SETUP_TIMEOUT_MS,
  type PostgresTestDatabase,
} from '@/database/postgres-test-database.test-helpers';
import { LifeLogItem, User } from '@/database/entities';
import { LIFE_ON_THIS_DAY_ITEMS } from './life-on-this-day';
import { LifeOnThisDayService } from './life-on-this-day.service';

/** Life ERP on this day on PostgreSQL: the items happening on the month and day in earlier years. */
describePostgres('PostgreSQL Life ERP on this day', () => {
  let database: PostgresTestDatabase;
  let dataSource: DataSource;
  let onThisDay: LifeOnThisDayService;
  let writerId: number;
  let otherId: number;

  beforeAll(async () => {
    database = await createPostgresTestDatabase();
    dataSource = database.dataSource;
    onThisDay = new LifeOnThisDayService(dataSource.getRepository(LifeLogItem));
  }, POSTGRES_SETUP_TIMEOUT_MS);
  afterAll(async () => { await database?.drop(); });

  beforeEach(async () => {
    await dataSource.query('TRUNCATE users RESTART IDENTITY CASCADE');
    writerId = (await dataSource.getRepository(User).save({ username: 'writer', email: 'writer@example.com' })).id;
    otherId = (await dataSource.getRepository(User).save({ username: 'other', email: 'other@example.com' })).id;
  });

  const logIn = async (userId: number, name: string, archived = false) => {
    const [area] = (await dataSource.query('INSERT INTO life_areas (user_id, name, archived_at) VALUES ($1, $2, $3) RETURNING id', [userId, `${name} area`, archived ? new Date() : null])) as { id: number }[];
    const [log] = (await dataSource.query('INSERT INTO life_logs (area_id, name, icon) VALUES ($1, $2, $3) RETURNING id', [area!.id, name, '🧳'])) as { id: number }[];
    return { areaId: area!.id, logId: log!.id };
  };
  const item = (logId: number, title: string, occurredOn: string | null, endedOn: string | null = null, status = 'done') =>
    dataSource.query('INSERT INTO life_log_items (log_id, title, status, occurred_on, ended_on) VALUES ($1, $2, $3, $4, $5)', [logId, title, status, occurredOn, endedOn]);
  const titles = async (today: string, userId = writerId) => (await onThisDay.items(userId, today)).items.map(({ title, yearsAgo, day }) => [title, yearsAgo, day]);

  it('finds the items of the same month and day in earlier years, a trip by any of its days, the latest years first', async () => {
    const trips = await logIn(writerId, 'Trips');
    await item(trips.logId, 'Lisbon', '2025-12-08', '2025-12-14');
    await item(trips.logId, 'Kyoto', '2021-12-10');
    await item(trips.logId, 'New year in Porto', '2023-12-28', '2024-01-02');
    await item(trips.logId, 'Concert', '2026-12-10');
    await item(trips.logId, 'Not this day', '2024-12-11');
    await item(trips.logId, 'Wished', '2024-12-10', null, 'wishlist');
    await item(trips.logId, 'Ongoing course', '2024-12-01', '2024-12-31', 'in_progress');
    await item(trips.logId, 'Undated', null);

    expect(await titles('2026-12-10')).toEqual([
      ['Lisbon', 1, '2025-12-10'],
      ['Ongoing course', 2, '2024-12-10'],
      ['Kyoto', 5, '2021-12-10'],
    ]);
    expect(await titles('2027-01-01')).toEqual([['New year in Porto', 3, '2024-01-01']]);
    const [lisbon] = (await onThisDay.items(writerId, '2026-12-10')).items;
    expect(lisbon).toEqual({
      itemId: expect.any(Number), title: 'Lisbon', logId: trips.logId, logName: 'Trips', logIcon: '🧳', areaId: trips.areaId,
      occurredOn: '2025-12-08', endedOn: '2025-12-14', day: '2025-12-10', yearsAgo: 1,
    });
  });

  it('keeps to the writer’s tracked logs and areas, a missing 29 February on the 28th, and the limit', async () => {
    const trips = await logIn(writerId, 'Trips');
    const archived = await logIn(writerId, 'Old', true);
    const others = await logIn(otherId, 'Their trips');
    await item(archived.logId, 'In an archived area', '2025-03-01');
    await item(others.logId, 'Someone else’s', '2025-03-01');
    await item(trips.logId, 'Leap day', '2024-02-29');
    await item(trips.logId, 'Spring', '2025-03-01');
    const [archivedLog] = (await dataSource.query('INSERT INTO life_logs (area_id, name, archived_at) VALUES ($1, $2, NOW()) RETURNING id', [trips.areaId, 'Archived log'])) as { id: number }[];
    await item(archivedLog!.id, 'In an archived log', '2025-03-01');

    expect(await titles('2026-03-01')).toEqual([['Spring', 1, '2025-03-01']]);
    expect(await titles('2025-02-28')).toEqual([['Leap day', 1, '2024-02-29']]);
    expect(await titles('2026-03-01', otherId)).toEqual([['Someone else’s', 1, '2025-03-01']]);

    for (let year = 2000; year < 2000 + LIFE_ON_THIS_DAY_ITEMS + 2; year += 1) await item(trips.logId, `Year ${year}`, `${year}-06-15`);
    const many = await titles('2026-06-15');
    expect(many).toHaveLength(LIFE_ON_THIS_DAY_ITEMS);
    expect(many[0]).toEqual(['Year 2011', 15, '2011-06-15']);
  });

  it('gives the daily values of the same day in earlier years, with their metric’s words, leaving out the rest', async () => {
    const { areaId } = await logIn(writerId, 'Life');
    const metric = async (name: string, type: string, extra: Record<string, unknown> = {}) => {
      const [row] = (await dataSource.query(
        `INSERT INTO life_metrics (area_id, name, type, frequency, min_value, max_value, unit, labels, archived_at, position)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING id`,
        [areaId, name, type, extra.frequency ?? 'day', extra.min ?? null, extra.max ?? null, extra.unit ?? null, JSON.stringify(extra.labels ?? []), extra.archived ? new Date() : null, extra.position ?? 0],
      )) as { id: number }[];
      return row!.id;
    };
    const value = (metricId: number, day: string, number: number | null, notApplicable = false) =>
      dataSource.query('INSERT INTO life_metric_values (metric_id, period_start, number_value, not_applicable) VALUES ($1, $2, $3, $4)', [metricId, day, number, notApplicable]);
    const mood = await metric('Mood', 'rating', { min: 1, max: 5, labels: [{ value: 4, label: 'Good' }], position: 0 });
    const sleep = await metric('Sleep', 'duration', { unit: 'hours', position: 1 });
    const notes = await metric('Notes', 'text', { position: 2 });
    const old = await metric('Old', 'number', { archived: true, position: 4 });
    await value(mood, '2025-12-10', 4);
    await value(mood, '2023-12-10', 2);
    await value(sleep, '2025-12-10', 7.5);
    await value(sleep, '2024-12-10', null, true);
    await value(mood, '2025-12-09', 5);
    await dataSource.query("INSERT INTO life_metric_values (metric_id, period_start, text_value) VALUES ($1, '2025-12-10', 'calm')", [notes]);
    await value(old, '2025-12-10', 9);

    const { values } = await onThisDay.items(writerId, '2026-12-10');
    expect(values.map(({ metricName, yearsAgo, day, value: number }) => [metricName, yearsAgo, day, number])).toEqual([
      ['Mood', 1, '2025-12-10', 4], ['Sleep', 1, '2025-12-10', 7.5], ['Mood', 3, '2023-12-10', 2],
    ]);
    expect(values[0]).toMatchObject({ areaName: 'Life area', type: 'rating', minValue: 1, maxValue: 5, labels: [{ value: 4, label: 'Good' }] });
    expect(values[1]).toMatchObject({ type: 'duration', unit: 'hours', minValue: null });
    expect((await onThisDay.items(otherId, '2026-12-10')).values).toEqual([]);
  });

  it('lists upcoming planned appointments and check-ups within 30 days, soonest first', async () => {
    const appointments = await logIn(writerId, 'Appointments');
    await item(appointments.logId, 'Dentist check-up', '2026-12-10', null, 'planned');
    await item(appointments.logId, 'Eye exam', '2026-12-20', null, 'planned');
    await item(appointments.logId, 'Too far away', '2027-02-01', null, 'planned');
    await item(appointments.logId, 'Past appointment', '2026-12-09', null, 'planned');
    await item(appointments.logId, 'Already done', '2026-12-12', null, 'done');

    const { upcoming } = await onThisDay.items(writerId, '2026-12-10');
    expect(upcoming.map(({ title, occurredOn, daysUntil }) => [title, occurredOn, daysUntil])).toEqual([
      ['Dentist check-up', '2026-12-10', 0],
      ['Eye exam', '2026-12-20', 10],
    ]);
  });
});
