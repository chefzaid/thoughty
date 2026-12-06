import type { QueryRunner } from 'typeorm';
import { LifeErpFormulas1793059200000 } from './migrations/1793059200000-life-erp-formulas';
import {
  createPostgresTestDatabase,
  describePostgres,
  POSTGRES_SETUP_TIMEOUT_MS,
  type PostgresTestDatabase,
} from './postgres-test-database.test-helpers';

describe('LifeErpFormulas1793059200000', () => {
  const queryRunner = { query: jest.fn() } as unknown as QueryRunner;
  const sql = () => (queryRunner.query as jest.Mock).mock.calls[0][0] as string;

  beforeEach(() => jest.clearAllMocks());

  it('gives formula metrics their formula and keeps the metrics each one reads', async () => {
    await new LifeErpFormulas1793059200000().up(queryRunner);

    expect(sql()).toContain('ADD COLUMN formula VARCHAR(1000) NULL');
    expect(sql()).toContain("CHECK ((type = 'formula') = (formula IS NOT NULL))");
    expect(sql()).toContain('CREATE TABLE life_metric_inputs');
    expect(sql()).toContain('input_metric_id INTEGER NOT NULL REFERENCES life_metrics(id) ON DELETE CASCADE');
    expect(sql()).toContain('CREATE INDEX idx_life_metric_inputs_input');
  });

  it('drops them with the formula metrics, which hold no values', async () => {
    await new LifeErpFormulas1793059200000().down(queryRunner);

    expect(sql()).toContain('DROP TABLE IF EXISTS life_metric_inputs');
    expect(sql()).toContain("DELETE FROM life_metrics WHERE type = 'formula'");
    expect(sql()).toContain('DROP COLUMN IF EXISTS formula');
  });
});

describePostgres('LifeErpFormulas1793059200000 on PostgreSQL', () => {
  let database: PostgresTestDatabase;

  beforeAll(async () => {
    database = await createPostgresTestDatabase();
  }, POSTGRES_SETUP_TIMEOUT_MS);
  afterAll(async () => { await database?.drop(); });

  const query = (sql: string, parameters: unknown[] = []) => database.dataSource.query(sql, parameters);
  const one = async (sql: string, parameters: unknown[]) => ((await query(sql, parameters)) as { id: number }[])[0].id;

  it('keeps a formula only on formula metrics, its inputs once each and never itself, and goes down and up again', async () => {
    const userId = await one(`INSERT INTO users (username, email) VALUES ('formulas', 'formulas@example.com') RETURNING id`, []);
    const areaId = await one(`INSERT INTO life_areas (user_id, name) VALUES ($1, 'Finances') RETURNING id`, [userId]);
    const income = await one(`INSERT INTO life_metrics (area_id, name, type, frequency) VALUES ($1, 'Income', 'number', 'month') RETURNING id`, [areaId]);
    const savings = await one(`INSERT INTO life_metrics (area_id, name, type, frequency) VALUES ($1, 'Savings', 'number', 'month') RETURNING id`, [areaId]);
    const rate = await one(
      `INSERT INTO life_metrics (area_id, name, type, frequency, formula) VALUES ($1, 'Savings rate', 'formula', 'month', $2) RETURNING id`,
      [areaId, `{${savings}} / {${income}} * 100`],
    );

    await expect(query(`INSERT INTO life_metrics (area_id, name, type, frequency) VALUES ($1, 'Broken', 'formula', 'month')`, [areaId]))
      .rejects.toThrow(/chk_life_metrics_formula/);
    await expect(query(`INSERT INTO life_metrics (area_id, name, type, frequency, formula) VALUES ($1, 'Odd', 'number', 'month', '1')`, [areaId]))
      .rejects.toThrow(/chk_life_metrics_formula/);
    await query('INSERT INTO life_metric_inputs (metric_id, input_metric_id) VALUES ($1, $2), ($1, $3)', [rate, savings, income]);
    await expect(query('INSERT INTO life_metric_inputs (metric_id, input_metric_id) VALUES ($1, $2)', [rate, income])).rejects.toThrow(/pk_life_metric_inputs/);
    await expect(query('INSERT INTO life_metric_inputs (metric_id, input_metric_id) VALUES ($1, $1)', [rate])).rejects.toThrow(/chk_life_metric_inputs_other/);

    // Either side going takes the row with it
    await query('DELETE FROM life_metrics WHERE id = $1', [income]);
    expect(await query('SELECT input_metric_id AS "inputId" FROM life_metric_inputs')).toEqual([{ inputId: savings }]);

    const runner = database.dataSource.createQueryRunner();
    try {
      await new LifeErpFormulas1793059200000().down(runner);
      expect(await runner.hasTable('life_metric_inputs')).toBe(false);
      expect(await runner.hasColumn('life_metrics', 'formula')).toBe(false);
      expect(await query('SELECT name FROM life_metrics ORDER BY id')).toEqual([{ name: 'Savings' }]);
      await new LifeErpFormulas1793059200000().up(runner);
      expect(await runner.hasColumn('life_metrics', 'formula')).toBe(true);
    } finally {
      await runner.release();
    }
  });
});
