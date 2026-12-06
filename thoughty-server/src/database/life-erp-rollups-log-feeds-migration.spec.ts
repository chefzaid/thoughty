import type { QueryRunner } from 'typeorm';
import { LifeErpRollupsLogFeeds1793145600000 } from './migrations/1793145600000-life-erp-rollups-log-feeds';
import {
  createPostgresTestDatabase,
  describePostgres,
  POSTGRES_SETUP_TIMEOUT_MS,
  type PostgresTestDatabase,
} from './postgres-test-database.test-helpers';

describe('LifeErpRollupsLogFeeds1793145600000', () => {
  const queryRunner = { query: jest.fn() } as unknown as QueryRunner;
  const sql = () => (queryRunner.query as jest.Mock).mock.calls[0][0] as string;

  beforeEach(() => jest.clearAllMocks());

  it('gives daily and weekly metrics a roll-up and log metrics their log and field', async () => {
    await new LifeErpRollupsLogFeeds1793145600000().up(queryRunner);

    expect(sql()).toContain("'formula', 'log')");
    expect(sql()).toContain("CHECK (rollup IN ('average', 'sum', 'min', 'max', 'last', 'count'))");
    expect(sql()).toContain("CHECK (rollup IS NULL OR frequency IN ('day', 'week'))");
    expect(sql()).toContain('ADD COLUMN log_id INTEGER NULL REFERENCES life_logs(id)');
    expect(sql()).toContain('ADD COLUMN log_field_id INTEGER NULL REFERENCES life_log_fields(id)');
    expect(sql()).toContain('CREATE INDEX idx_life_metrics_log ');
  });

  it('turns log metrics back into numbers, keeping what was typed', async () => {
    await new LifeErpRollupsLogFeeds1793145600000().down(queryRunner);

    expect(sql()).toContain("UPDATE life_metrics SET type = 'number' WHERE type = 'log'");
    expect(sql()).toContain('DROP COLUMN IF EXISTS log_id');
    expect(sql()).toContain('DROP COLUMN IF EXISTS rollup');
  });
});

describePostgres('LifeErpRollupsLogFeeds1793145600000 on PostgreSQL', () => {
  let database: PostgresTestDatabase;

  beforeAll(async () => {
    database = await createPostgresTestDatabase();
  }, POSTGRES_SETUP_TIMEOUT_MS);
  afterAll(async () => { await database?.drop(); });

  const query = (sql: string, parameters: unknown[] = []) => database.dataSource.query(sql, parameters);
  const one = async (sql: string, parameters: unknown[]) => ((await query(sql, parameters)) as { id: number }[])[0].id;

  it('keeps roll-ups on daily and weekly metrics, a log on log metrics only, and goes down and up again', async () => {
    const userId = await one(`INSERT INTO users (username, email) VALUES ('rollups', 'rollups@example.com') RETURNING id`, []);
    const areaId = await one(`INSERT INTO life_areas (user_id, name) VALUES ($1, 'Travels') RETURNING id`, [userId]);
    const logId = await one(`INSERT INTO life_logs (area_id, name) VALUES ($1, 'Trips') RETURNING id`, [areaId]);
    const fieldId = await one(`INSERT INTO life_log_fields (log_id, name, type) VALUES ($1, 'Expenses', 'money') RETURNING id`, [logId]);
    await query(`INSERT INTO life_metrics (area_id, name, type, frequency, rollup) VALUES ($1, 'Steps', 'number', 'day', 'sum')`, [areaId]);
    await expect(query(`INSERT INTO life_metrics (area_id, name, type, frequency, rollup) VALUES ($1, 'Mood', 'rating', 'month', 'average')`, [areaId]))
      .rejects.toThrow(/chk_life_metrics_rollup_frequency/);
    await expect(query(`INSERT INTO life_metrics (area_id, name, type, frequency, rollup) VALUES ($1, 'Sleep', 'number', 'day', 'median')`, [areaId]))
      .rejects.toThrow(/chk_life_metrics_rollup/);
    const spent = await one(
      `INSERT INTO life_metrics (area_id, name, type, frequency, log_id, log_field_id) VALUES ($1, 'Spent', 'log', 'year', $2, $3) RETURNING id`,
      [areaId, logId, fieldId],
    );
    await expect(query(`INSERT INTO life_metrics (area_id, name, type, frequency) VALUES ($1, 'Trips', 'log', 'year')`, [areaId]))
      .rejects.toThrow(/chk_life_metrics_log/);
    await expect(query(`INSERT INTO life_metrics (area_id, name, type, frequency, log_id) VALUES ($1, 'Count', 'number', 'year', $2)`, [areaId, logId]))
      .rejects.toThrow(/chk_life_metrics_log/);
    // A log feeding a metric stays while the metric reads it, but goes with it when the writer goes
    await expect(query('DELETE FROM life_logs WHERE id = $1', [logId])).rejects.toThrow(/foreign key/);

    const runner = database.dataSource.createQueryRunner();
    try {
      await new LifeErpRollupsLogFeeds1793145600000().down(runner);
      expect(await runner.hasColumn('life_metrics', 'rollup')).toBe(false);
      expect(await query('SELECT type FROM life_metrics WHERE id = $1', [spent])).toEqual([{ type: 'number' }]);
      await new LifeErpRollupsLogFeeds1793145600000().up(runner);
      expect(await runner.hasColumn('life_metrics', 'log_field_id')).toBe(true);
    } finally {
      await runner.release();
    }
    await query(`UPDATE life_metrics SET type = 'log', log_id = $2 WHERE id = $1`, [spent, logId]);
    await query('DELETE FROM users WHERE id = $1', [userId]);
    expect(await query('SELECT id FROM life_logs')).toEqual([]);
  });
});
