import type { QueryRunner } from 'typeorm';
import { LifeErpRatingSteps1794096000000 } from './migrations/1794096000000-life-erp-rating-steps';
import {
  createPostgresTestDatabase,
  describePostgres,
  POSTGRES_SETUP_TIMEOUT_MS,
  type PostgresTestDatabase,
} from './postgres-test-database.test-helpers';

describe('LifeErpRatingSteps1794096000000', () => {
  const queryRunner = { query: jest.fn() } as unknown as QueryRunner;
  const sql = () => (queryRunner.query as jest.Mock).mock.calls[0][0] as string;

  beforeEach(() => jest.clearAllMocks());

  it('gives a rating a step above zero', async () => {
    await new LifeErpRatingSteps1794096000000().up(queryRunner);
    expect(sql()).toContain('ADD COLUMN step NUMERIC(10, 4) NULL');
    expect(sql()).toContain("CHECK (step IS NULL OR (type = 'rating' AND step > 0))");
  });

  it('drops the step going down', async () => {
    await new LifeErpRatingSteps1794096000000().down(queryRunner);
    expect(sql()).toContain('DROP COLUMN IF EXISTS step');
  });
});

describePostgres('LifeErpRatingSteps1794096000000 on PostgreSQL', () => {
  let database: PostgresTestDatabase;

  beforeAll(async () => {
    database = await createPostgresTestDatabase();
  }, POSTGRES_SETUP_TIMEOUT_MS);
  afterAll(async () => { await database?.drop(); });

  const query = (sql: string, parameters: unknown[] = []) => database.dataSource.query(sql, parameters);
  const one = async (sql: string, parameters: unknown[]) => ((await query(sql, parameters)) as { id: number }[])[0].id;

  it('keeps a rating’s step, refuses one elsewhere or at zero, and goes down and up again', async () => {
    const userId = await one(`INSERT INTO users (username, email) VALUES ('steps', 'steps@example.com') RETURNING id`, []);
    const areaId = await one(`INSERT INTO life_areas (user_id, name) VALUES ($1, 'Life') RETURNING id`, [userId]);
    await query(`INSERT INTO life_metrics (area_id, name, type, frequency, min_value, max_value, step) VALUES ($1, 'Sleep', 'rating', 'day', 1, 10, 0.5)`, [areaId]);
    await expect(query(`INSERT INTO life_metrics (area_id, name, type, frequency, step) VALUES ($1, 'Weight', 'number', 'month', 0.5)`, [areaId]))
      .rejects.toThrow(/chk_life_metrics_step/);
    await expect(query(`INSERT INTO life_metrics (area_id, name, type, frequency, step) VALUES ($1, 'Zero', 'rating', 'month', 0)`, [areaId]))
      .rejects.toThrow(/chk_life_metrics_step/);

    const runner = database.dataSource.createQueryRunner();
    try {
      await new LifeErpRatingSteps1794096000000().down(runner);
      expect(await runner.hasColumn('life_metrics', 'step')).toBe(false);
      await new LifeErpRatingSteps1794096000000().up(runner);
      expect(await runner.hasColumn('life_metrics', 'step')).toBe(true);
    } finally {
      await runner.release();
    }
  });
});
