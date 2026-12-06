import type { QueryRunner } from 'typeorm';
import { LifeErpValueMarkers1793664000000 } from './migrations/1793664000000-life-erp-value-markers';
import {
  createPostgresTestDatabase,
  describePostgres,
  POSTGRES_SETUP_TIMEOUT_MS,
  type PostgresTestDatabase,
} from './postgres-test-database.test-helpers';

describe('LifeErpValueMarkers1793664000000', () => {
  const queryRunner = { query: jest.fn() } as unknown as QueryRunner;
  const sql = () => (queryRunner.query as jest.Mock).mock.calls[0][0] as string;

  beforeEach(() => jest.clearAllMocks());

  it('lets a value carry a marker, trimmed', async () => {
    await new LifeErpValueMarkers1793664000000().up(queryRunner);

    expect(sql()).toContain('ADD COLUMN marker VARCHAR(100) NULL');
    expect(sql()).toContain('CHECK (marker IS NULL OR marker = btrim(marker))');
  });

  it('drops the markers going down', async () => {
    await new LifeErpValueMarkers1793664000000().down(queryRunner);

    expect(sql()).toContain('DROP CONSTRAINT IF EXISTS chk_life_metric_values_marker');
    expect(sql()).toContain('DROP COLUMN IF EXISTS marker');
  });
});

describePostgres('LifeErpValueMarkers1793664000000 on PostgreSQL', () => {
  let database: PostgresTestDatabase;

  beforeAll(async () => {
    database = await createPostgresTestDatabase();
  }, POSTGRES_SETUP_TIMEOUT_MS);
  afterAll(async () => { await database?.drop(); });

  const query = (sql: string, parameters: unknown[] = []) => database.dataSource.query(sql, parameters);
  const one = async (sql: string, parameters: unknown[]) => ((await query(sql, parameters)) as { id: number }[])[0].id;

  it('keeps a marker with or without words, refuses one with spaces around it, and goes down and up again', async () => {
    const userId = await one(`INSERT INTO users (username, email) VALUES ('markers', 'markers@example.com') RETURNING id`, []);
    const areaId = await one(`INSERT INTO life_areas (user_id, name) VALUES ($1, 'Socials') RETURNING id`, [userId]);
    const metricId = await one(`INSERT INTO life_metrics (area_id, name, type, frequency) VALUES ($1, 'Dating', 'rating', 'month') RETURNING id`, [areaId]);
    await query(`INSERT INTO life_metric_values (metric_id, period_start, number_value, marker) VALUES ($1, '2026-03-01', 2, 'breakup')`, [metricId]);
    await query(`INSERT INTO life_metric_values (metric_id, period_start, number_value, marker) VALUES ($1, '2026-04-01', 3, '')`, [metricId]);
    await query(`INSERT INTO life_metric_values (metric_id, period_start, number_value) VALUES ($1, '2026-05-01', 4)`, [metricId]);
    await expect(query(`INSERT INTO life_metric_values (metric_id, period_start, number_value, marker) VALUES ($1, '2026-06-01', 4, ' met Sam')`, [metricId]))
      .rejects.toThrow(/chk_life_metric_values_marker/);

    const runner = database.dataSource.createQueryRunner();
    try {
      await new LifeErpValueMarkers1793664000000().down(runner);
      expect(await query('SELECT COUNT(*)::int AS count FROM life_metric_values')).toEqual([{ count: 3 }]);
      await new LifeErpValueMarkers1793664000000().up(runner);
      expect(await query('SELECT COUNT(*)::int AS count FROM life_metric_values WHERE marker IS NOT NULL')).toEqual([{ count: 0 }]);
    } finally {
      await runner.release();
    }
  });
});
