import type { DataSource } from 'typeorm';
import {
  createPostgresTestDatabase,
  describePostgres,
  POSTGRES_SETUP_TIMEOUT_MS,
  type PostgresTestDatabase,
} from '@/database/postgres-test-database.test-helpers';
import { WritersCalendarService } from './writers-calendar.service';

describePostgres('PostgreSQL writer’s calendar', () => {
  let database: PostgresTestDatabase;
  let dataSource: DataSource;
  let service: WritersCalendarService;
  let writerId: number;
  let weeklyId: number;
  let monthlyId: number;

  beforeAll(async () => {
    database = await createPostgresTestDatabase();
    dataSource = database.dataSource;
    service = new WritersCalendarService(dataSource);
  }, POSTGRES_SETUP_TIMEOUT_MS);
  afterAll(async () => { await database?.drop(); });

  const query = (sql: string, parameters: unknown[] = []) => dataSource.query(sql, parameters);
  const one = async (sql: string, parameters: unknown[]) => ((await query(sql, parameters)) as { id: number }[])[0].id;
  const periods = async (table: string, metricId: number) =>
    ((await query(`SELECT to_char(period_start, 'YYYY-MM-DD') AS day FROM ${table} WHERE metric_id = $1 ORDER BY period_start`, [metricId])) as { day: string }[])
      .map((row) => row.day);

  beforeEach(async () => {
    await query('TRUNCATE users RESTART IDENTITY CASCADE');
    writerId = await one(`INSERT INTO users (username, email) VALUES ('writer', 'writer@example.com') RETURNING id`, []);
    const areaId = await one(`INSERT INTO life_areas (user_id, name) VALUES ($1, 'Health') RETURNING id`, [writerId]);
    weeklyId = await one(`INSERT INTO life_metrics (area_id, name, type, frequency) VALUES ($1, 'Sport', 'number', 'week') RETURNING id`, [areaId]);
    monthlyId = await one(`INSERT INTO life_metrics (area_id, name, type, frequency) VALUES ($1, 'Mood', 'number', 'month') RETURNING id`, [areaId]);
    await query(
      `INSERT INTO life_metric_values (metric_id, period_start, number_value)
       VALUES ($1, '2026-02-23', 1), ($1, '2026-03-02', 2), ($1, '2026-03-09', 3), ($2, '2026-03-01', 4)`,
      [weeklyId, monthlyId],
    );
    const entryId = await one(`INSERT INTO entries (user_id, date, content) VALUES ($1, '2026-03-04', 'A run') RETURNING id`, [writerId]);
    await query(`INSERT INTO life_entry_links (entry_id, metric_id, period_start) VALUES ($1, $2, '2026-03-02'), ($1, $3, '2026-03-01')`, [entryId, weeklyId, monthlyId]);
  });

  it('starts as the browser reports, and moves weekly values and their notes with the week start in use, losing none', async () => {
    await expect(service.get(writerId)).resolves.toMatchObject({ effectiveTimeZone: 'Europe/Paris', effectiveWeekStart: 'monday' });

    // A Sunday-first browser: each Monday week becomes the Sunday week holding its Thursday
    await service.reportDevice(writerId, { timeZone: 'America/New_York', weekStart: 'sunday' });
    expect(await periods('life_metric_values', weeklyId)).toEqual(['2026-02-22', '2026-03-01', '2026-03-08']);
    expect(await periods('life_entry_links', weeklyId)).toEqual(['2026-03-01']);
    // Other frequencies keep their periods
    expect(await periods('life_metric_values', monthlyId)).toEqual(['2026-03-01']);
    expect(await periods('life_entry_links', monthlyId)).toEqual(['2026-03-01']);

    // The same browser again changes nothing; a choice of Saturday moves them on, and following the device brings them back
    await service.reportDevice(writerId, { timeZone: 'America/New_York', weekStart: 'sunday' });
    expect(await periods('life_metric_values', weeklyId)).toEqual(['2026-02-22', '2026-03-01', '2026-03-08']);
    await service.update(writerId, { timeZone: null, weekStart: 'saturday' });
    expect(await periods('life_metric_values', weeklyId)).toEqual(['2026-02-21', '2026-02-28', '2026-03-07']);
    await service.update(writerId, { timeZone: null, weekStart: null });
    expect(await periods('life_metric_values', weeklyId)).toEqual(['2026-02-22', '2026-03-01', '2026-03-08']);
    await service.update(writerId, { timeZone: null, weekStart: 'monday' });
    expect(await periods('life_metric_values', weeklyId)).toEqual(['2026-02-23', '2026-03-02', '2026-03-09']);
    expect((await query('SELECT number_value FROM life_metric_values WHERE metric_id = $1 ORDER BY period_start', [weeklyId])).map((row: { number_value: string }) => Number(row.number_value)))
      .toEqual([1, 2, 3]);
  });

  it('moves every reminder, the memoir’s question and the cloud backups to the zone in use, each at its own hour', async () => {
    const later = new Date('2030-01-01T00:00:00Z');
    await query(
      `INSERT INTO life_check_in_reminders (user_id, delivery_hour, time_zone, next_send_at) VALUES ($1, 19, 'Europe/Paris', $2)`,
      [writerId, later],
    );
    await query(`INSERT INTO on_this_day_emails (user_id, delivery_hour, time_zone, next_send_at) VALUES ($1, 8, 'Europe/Paris', $2)`, [writerId, later]);
    const diaryId = await one(`INSERT INTO diaries (user_id, name) VALUES ($1, 'Home') RETURNING id`, [writerId]);
    await query(
      `INSERT INTO diary_writing_reminders (diary_id, user_id, delivery_hour, time_zone, next_send_at) VALUES ($1, $2, 7, 'Europe/Paris', $3)`,
      [diaryId, writerId, later],
    );
    await query(`INSERT INTO memoir_programs (user_id, delivery_weekday, time_zone, next_delivery_at) VALUES ($1, 1, 'Europe/Paris', $2)`, [writerId, later]);
    await query(`INSERT INTO settings (user_id, key, value) VALUES ($1, 'cloud_dropbox_sync_time_zone', 'Europe/Paris'), ($1, 'timezone_note', 'Europe/Paris')`, [writerId]);

    await service.update(writerId, { timeZone: 'asia/tokyo', weekStart: null });

    await expect(service.effective(writerId)).resolves.toEqual({ timeZone: 'Asia/Tokyo', weekStart: 'monday' });
    const zones = await query(`
      SELECT 'check-in' AS what, time_zone AS zone, EXTRACT(HOUR FROM next_send_at AT TIME ZONE 'Asia/Tokyo')::int AS hour FROM life_check_in_reminders
      UNION ALL SELECT 'on this day', time_zone, EXTRACT(HOUR FROM next_send_at AT TIME ZONE 'Asia/Tokyo')::int FROM on_this_day_emails
      UNION ALL SELECT 'diary', time_zone, EXTRACT(HOUR FROM next_send_at AT TIME ZONE 'Asia/Tokyo')::int FROM diary_writing_reminders
      UNION ALL SELECT 'memoir', time_zone, EXTRACT(ISODOW FROM next_delivery_at AT TIME ZONE 'Asia/Tokyo')::int FROM memoir_programs
      ORDER BY 1`);
    expect(zones).toEqual([
      { what: 'check-in', zone: 'Asia/Tokyo', hour: 19 },
      { what: 'diary', zone: 'Asia/Tokyo', hour: 7 },
      { what: 'memoir', zone: 'Asia/Tokyo', hour: 1 },
      { what: 'on this day', zone: 'Asia/Tokyo', hour: 8 },
    ]);
    expect(await query(`SELECT key, value FROM settings WHERE user_id = $1 ORDER BY key`, [writerId])).toEqual([
      { key: 'cloud_dropbox_sync_time_zone', value: 'Asia/Tokyo' },
      { key: 'timezone_note', value: 'Europe/Paris' },
    ]);

    // Back to the device: none reported yet, so Europe/Paris
    await service.update(writerId, { timeZone: null, weekStart: null });
    expect(await query('SELECT time_zone FROM life_check_in_reminders')).toEqual([{ time_zone: 'Europe/Paris' }]);
  });
});
