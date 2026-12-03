import type { QueryRunner } from 'typeorm';
import { LifeErpValueTypes1792540800000 } from './migrations/1792540800000-life-erp-value-types';
import {
  createPostgresTestDatabase,
  describePostgres,
  POSTGRES_SETUP_TIMEOUT_MS,
  type PostgresTestDatabase,
} from './postgres-test-database.test-helpers';

describe('LifeErpValueTypes1792540800000', () => {
  const queryRunner = { query: jest.fn() } as unknown as QueryRunner;
  const sql = () => (queryRunner.query as jest.Mock).mock.calls[0][0] as string;

  beforeEach(() => jest.clearAllMocks());

  it('adds a choice and a text column, and lets a row hold exactly one value unless not applicable', async () => {
    await new LifeErpValueTypes1792540800000().up(queryRunner);

    expect(queryRunner.query).toHaveBeenCalledTimes(1);
    expect(sql()).toContain('ADD COLUMN choice_value INTEGER NULL');
    expect(sql()).toContain('ADD COLUMN text_value VARCHAR(500) NULL');
    expect(sql()).toContain('WHEN not_applicable THEN num_nonnulls(number_value, choice_value, text_value) = 0');
    expect(sql()).toContain('ELSE num_nonnulls(number_value, choice_value, text_value) = 1');
  });

  it('deletes the choices and texts on the way down, then puts the number-only check back', async () => {
    await new LifeErpValueTypes1792540800000().down(queryRunner);

    expect(sql().indexOf('DELETE FROM life_metric_values')).toBeLessThan(sql().indexOf('DROP COLUMN text_value'));
    expect(sql()).toContain('CHECK (not_applicable = (number_value IS NULL))');
  });
});

describePostgres('LifeErpValueTypes1792540800000 on PostgreSQL', () => {
  let database: PostgresTestDatabase;

  beforeAll(async () => {
    database = await createPostgresTestDatabase();
  }, POSTGRES_SETUP_TIMEOUT_MS);
  afterAll(async () => { await database?.drop(); });

  const one = async (sql: string, parameters: unknown[]) => ((await database.dataSource.query(sql, parameters)) as { id: number }[])[0].id;
  const insert = (metricId: number, period: string, columns: string, values: unknown[]) => database.dataSource.query(
    `INSERT INTO life_metric_values (metric_id, period_start, ${columns}) VALUES ($1, $2, ${values.map((_, index) => `$${index + 3}`).join(', ')})`,
    [metricId, period, ...values],
  );

  it('takes one number, choice or text per period, or not applicable alone', async () => {
    const userId = await one(`INSERT INTO users (username, email) VALUES ('types', 'types@example.com') RETURNING id`, []);
    const areaId = await one(`INSERT INTO life_areas (user_id, name) VALUES ($1, 'Workout') RETURNING id`, [userId]);
    const metricId = await one(
      `INSERT INTO life_metrics (area_id, name, type, frequency, labels) VALUES ($1, 'Program', 'choice', 'week', '[{"value":1,"label":"Push"}]') RETURNING id`,
      [areaId],
    );

    await insert(metricId, '2026-03-02', 'choice_value', [1]);
    await insert(metricId, '2026-03-09', 'text_value', ['Rest week']);
    await insert(metricId, '2026-03-16', 'number_value', [0]);
    await insert(metricId, '2026-03-23', 'not_applicable', [true]);
    await expect(insert(metricId, '2026-03-30', 'choice_value, text_value', [1, 'Both'])).rejects.toThrow(/chk_life_metric_values_kind/);
    await expect(insert(metricId, '2026-04-06', 'choice_value, not_applicable', [1, true])).rejects.toThrow(/chk_life_metric_values_kind/);
    await expect(insert(metricId, '2026-04-13', 'not_applicable', [false])).rejects.toThrow(/chk_life_metric_values_kind/);
  });

  it('goes down, dropping choices and texts and keeping numbers, and up again', async () => {
    const runner = database.dataSource.createQueryRunner();
    try {
      await new LifeErpValueTypes1792540800000().down(runner);
      const kept = (await runner.query('SELECT number_value, not_applicable FROM life_metric_values ORDER BY period_start')) as unknown[];
      expect(kept).toHaveLength(2);
      expect(await runner.hasColumn('life_metric_values', 'text_value')).toBe(false);
      await new LifeErpValueTypes1792540800000().up(runner);
      expect(await runner.hasColumn('life_metric_values', 'choice_value')).toBe(true);
    } finally {
      await runner.release();
    }
  });
});
