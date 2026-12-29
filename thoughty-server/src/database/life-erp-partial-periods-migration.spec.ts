import type { QueryRunner } from 'typeorm';
import { LifeErpPartialPeriods1794700800000 } from './migrations/1794700800000-life-erp-partial-periods';
import {
  createPostgresTestDatabase,
  describePostgres,
  POSTGRES_SETUP_TIMEOUT_MS,
  type PostgresTestDatabase,
} from './postgres-test-database.test-helpers';

describe('LifeErpPartialPeriods1794700800000', () => {
  const queryRunner = { query: jest.fn() } as unknown as QueryRunner;
  const sql = () => (queryRunner.query as jest.Mock).mock.calls[0][0] as string;

  beforeEach(() => jest.clearAllMocks());

  it('adds an optional partial-period coverage column between 0 and 1, never on not applicable', async () => {
    await new LifeErpPartialPeriods1794700800000().up(queryRunner);

    expect(sql()).toContain('ADD COLUMN coverage NUMERIC(5, 4) NULL');
    expect(sql()).toContain('CHECK (coverage IS NULL OR (coverage > 0 AND coverage < 1 AND NOT not_applicable))');
  });

  it('drops the partial-period coverage column going down', async () => {
    await new LifeErpPartialPeriods1794700800000().down(queryRunner);

    expect(sql()).toContain('DROP CONSTRAINT IF EXISTS chk_life_metric_values_coverage');
    expect(sql()).toContain('DROP COLUMN IF EXISTS coverage');
  });
});

describePostgres('LifeErpPartialPeriods1794700800000 on PostgreSQL', () => {
  let database: PostgresTestDatabase;

  beforeAll(async () => {
    database = await createPostgresTestDatabase();
  }, POSTGRES_SETUP_TIMEOUT_MS);
  afterAll(async () => { await database?.drop(); });

  const query = (sql: string, parameters: unknown[] = []) => database.dataSource.query(sql, parameters);
  const one = async (sql: string, parameters: unknown[]) => ((await query(sql, parameters)) as { id: number }[])[0].id;

  it('accepts partial coverage strictly between 0 and 1, refuses out-of-range or not-applicable coverage, and goes down and up again', async () => {
    const userId = await one(`INSERT INTO users (username, email) VALUES ('partial', 'partial@example.com') RETURNING id`, []);
    const areaId = await one(`INSERT INTO life_areas (user_id, name) VALUES ($1, 'Health') RETURNING id`, [userId]);
    const metricId = await one(`INSERT INTO life_metrics (area_id, name, type, frequency) VALUES ($1, 'Sleep', 'rating', 'month') RETURNING id`, [areaId]);
    await query(`INSERT INTO life_metric_values (metric_id, period_start, number_value, coverage) VALUES ($1, '2026-03-01', 4, 0.5)`, [metricId]);
    await query(`INSERT INTO life_metric_values (metric_id, period_start, number_value) VALUES ($1, '2026-04-01', 5)`, [metricId]);
    await expect(query(`INSERT INTO life_metric_values (metric_id, period_start, number_value, coverage) VALUES ($1, '2026-05-01', 4, 0)`, [metricId]))
      .rejects.toThrow(/chk_life_metric_values_coverage/);
    await expect(query(`INSERT INTO life_metric_values (metric_id, period_start, number_value, coverage) VALUES ($1, '2026-06-01', 4, 1)`, [metricId]))
      .rejects.toThrow(/chk_life_metric_values_coverage/);
    await expect(query(`INSERT INTO life_metric_values (metric_id, period_start, not_applicable, coverage) VALUES ($1, '2026-07-01', TRUE, 0.5)`, [metricId]))
      .rejects.toThrow(/chk_life_metric_values_coverage/);

    const runner = database.dataSource.createQueryRunner();
    try {
      await new LifeErpPartialPeriods1794700800000().down(runner);
      expect(await query('SELECT COUNT(*)::int AS count FROM life_metric_values')).toEqual([{ count: 2 }]);
      await new LifeErpPartialPeriods1794700800000().up(runner);
      expect(await query('SELECT COUNT(*)::int AS count FROM life_metric_values WHERE coverage IS NOT NULL')).toEqual([{ count: 0 }]);
    } finally {
      await runner.release();
    }
  });
});
