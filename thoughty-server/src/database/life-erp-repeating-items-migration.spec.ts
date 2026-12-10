import type { QueryRunner } from 'typeorm';
import { LifeErpRepeatingItems1793750400000 } from './migrations/1793750400000-life-erp-repeating-items';
import {
  createPostgresTestDatabase,
  describePostgres,
  POSTGRES_SETUP_TIMEOUT_MS,
  type PostgresTestDatabase,
} from './postgres-test-database.test-helpers';

describe('LifeErpRepeatingItems1793750400000', () => {
  const queryRunner = { query: jest.fn() } as unknown as QueryRunner;
  const sql = () => (queryRunner.query as jest.Mock).mock.calls[0][0] as string;

  beforeEach(() => jest.clearAllMocks());

  it('lets an item repeat every week, month or year from its day, until a later day', async () => {
    await new LifeErpRepeatingItems1793750400000().up(queryRunner);

    expect(sql()).toContain('ADD COLUMN repeat_every VARCHAR(8) NULL');
    expect(sql()).toContain("repeat_every IN ('week', 'month', 'year') AND occurred_on IS NOT NULL");
    expect(sql()).toContain('ADD COLUMN repeated_on DATE NULL');
    expect(sql()).toContain('WHERE repeat_every IS NOT NULL');
  });

  it('drops the repeats going down', async () => {
    await new LifeErpRepeatingItems1793750400000().down(queryRunner);

    expect(sql()).toContain('DROP INDEX IF EXISTS idx_life_log_items_repeating');
    expect(sql()).toContain('DROP COLUMN IF EXISTS repeat_every');
  });
});

describePostgres('LifeErpRepeatingItems1793750400000 on PostgreSQL', () => {
  let database: PostgresTestDatabase;

  beforeAll(async () => {
    database = await createPostgresTestDatabase();
  }, POSTGRES_SETUP_TIMEOUT_MS);
  afterAll(async () => { await database?.drop(); });

  const query = (sql: string, parameters: unknown[] = []) => database.dataSource.query(sql, parameters);
  const one = async (sql: string, parameters: unknown[]) => ((await query(sql, parameters)) as { id: number }[])[0].id;

  it('keeps a repeat with a day, refuses one without, a bad period or an end before the day, and goes down and up again', async () => {
    const userId = await one(`INSERT INTO users (username, email) VALUES ('repeats', 'repeats@example.com') RETURNING id`, []);
    const areaId = await one(`INSERT INTO life_areas (user_id, name) VALUES ($1, 'Money') RETURNING id`, [userId]);
    const logId = await one(`INSERT INTO life_logs (area_id, name) VALUES ($1, 'Subscriptions') RETURNING id`, [areaId]);
    const item = (title: string, occurredOn: string | null, every: string | null, until: string | null = null) =>
      query('INSERT INTO life_log_items (log_id, title, occurred_on, repeat_every, repeat_until) VALUES ($1, $2, $3, $4, $5)', [logId, title, occurredOn, every, until]);
    await item('Music', '2026-01-05', 'month', '2026-12-31');
    await item('Gym', '2026-01-06', 'week');
    await expect(item('Someday', null, 'year')).rejects.toThrow(/chk_life_log_items_repeat/);
    await expect(item('Daily', '2026-01-05', 'day')).rejects.toThrow(/chk_life_log_items_repeat/);
    await expect(item('Early end', '2026-01-05', 'month', '2025-12-31')).rejects.toThrow(/chk_life_log_items_repeat/);
    await expect(item('End alone', '2026-01-05', null, '2026-12-31')).rejects.toThrow(/chk_life_log_items_repeat/);

    const runner = database.dataSource.createQueryRunner();
    try {
      await new LifeErpRepeatingItems1793750400000().down(runner);
      expect(await query('SELECT COUNT(*)::int AS count FROM life_log_items')).toEqual([{ count: 2 }]);
      await new LifeErpRepeatingItems1793750400000().up(runner);
      expect(await query('SELECT COUNT(*)::int AS count FROM life_log_items WHERE repeat_every IS NOT NULL')).toEqual([{ count: 0 }]);
    } finally {
      await runner.release();
    }
  });
});
