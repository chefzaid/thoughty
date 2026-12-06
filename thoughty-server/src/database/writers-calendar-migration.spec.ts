import type { QueryRunner } from 'typeorm';
import { WritersCalendar1792972800000 } from './migrations/1792972800000-writers-calendar';
import {
  createPostgresTestDatabase,
  describePostgres,
  POSTGRES_SETUP_TIMEOUT_MS,
  type PostgresTestDatabase,
} from './postgres-test-database.test-helpers';

describe('WritersCalendar1792972800000', () => {
  const queryRunner = { query: jest.fn() } as unknown as QueryRunner;
  const sql = () => (queryRunner.query as jest.Mock).mock.calls[0][0] as string;

  beforeEach(() => jest.clearAllMocks());

  it('gives writers a chosen and a reported time zone and week start, starting the device zone from their reminders', async () => {
    await new WritersCalendar1792972800000().up(queryRunner);

    expect(sql()).toContain('ADD COLUMN time_zone VARCHAR(64) NULL');
    expect(sql()).toContain('ADD COLUMN device_week_start VARCHAR(8) NULL');
    expect(sql()).toContain("CHECK (week_start IN ('monday', 'saturday', 'sunday'))");
    expect(sql()).toContain('SELECT user_id, time_zone, 0 AS rank, updated_at FROM life_check_in_reminders');
    expect(sql()).toContain('ORDER BY user_id, rank, updated_at DESC');
  });

  it('drops them', async () => {
    await new WritersCalendar1792972800000().down(queryRunner);

    expect(sql()).toContain('DROP COLUMN IF EXISTS device_time_zone');
    expect(sql()).toContain('DROP CONSTRAINT IF EXISTS chk_users_week_start');
  });
});

describePostgres('WritersCalendar1792972800000 on PostgreSQL', () => {
  let database: PostgresTestDatabase;

  beforeAll(async () => {
    database = await createPostgresTestDatabase();
  }, POSTGRES_SETUP_TIMEOUT_MS);
  afterAll(async () => { await database?.drop(); });

  const query = (sql: string, parameters: unknown[] = []) => database.dataSource.query(sql, parameters);
  const one = async (sql: string, parameters: unknown[]) => ((await query(sql, parameters)) as { id: number }[])[0].id;

  it('starts each device zone from the check-in reminder’s, else the reminder changed last, and keeps every reminder as it was', async () => {
    const runner = database.dataSource.createQueryRunner();
    try {
      await new WritersCalendar1792972800000().down(runner);
      const checkingIn = await one(`INSERT INTO users (username, email) VALUES ('checking-in', 'a@example.com') RETURNING id`, []);
      const emailed = await one(`INSERT INTO users (username, email) VALUES ('emailed', 'b@example.com') RETURNING id`, []);
      const none = await one(`INSERT INTO users (username, email) VALUES ('none', 'c@example.com') RETURNING id`, []);
      await query(
        `INSERT INTO life_check_in_reminders (user_id, delivery_hour, time_zone, next_send_at) VALUES ($1, 19, 'Asia/Tokyo', NOW())`,
        [checkingIn],
      );
      await query(
        `INSERT INTO on_this_day_emails (user_id, delivery_hour, time_zone, next_send_at, updated_at)
         VALUES ($1, 8, 'Europe/Paris', NOW(), NOW()), ($2, 8, 'America/New_York', NOW(), NOW() - INTERVAL '1 day')`,
        [checkingIn, emailed],
      );
      await query(
        `INSERT INTO year_review_emails (user_id, delivery_hour, time_zone, next_send_at, updated_at) VALUES ($1, 9, 'Europe/Lisbon', NOW(), NOW())`,
        [emailed],
      );

      await new WritersCalendar1792972800000().up(runner);

      expect(await query('SELECT id, time_zone, week_start, device_time_zone, device_week_start FROM users ORDER BY id')).toEqual([
        { id: checkingIn, time_zone: null, week_start: null, device_time_zone: 'Asia/Tokyo', device_week_start: null },
        { id: emailed, time_zone: null, week_start: null, device_time_zone: 'Europe/Lisbon', device_week_start: null },
        { id: none, time_zone: null, week_start: null, device_time_zone: null, device_week_start: null },
      ]);
      expect(await query('SELECT user_id, delivery_hour, time_zone FROM life_check_in_reminders'))
        .toEqual([{ user_id: checkingIn, delivery_hour: 19, time_zone: 'Asia/Tokyo' }]);
      await expect(query(`UPDATE users SET week_start = 'friday' WHERE id = $1`, [none])).rejects.toThrow(/chk_users_week_start/);
      await expect(query(`UPDATE users SET device_week_start = 'tuesday' WHERE id = $1`, [none])).rejects.toThrow(/chk_users_device_week_start/);
    } finally {
      await runner.release();
    }
  });
});
