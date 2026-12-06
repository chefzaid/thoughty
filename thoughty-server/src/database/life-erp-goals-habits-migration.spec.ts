import type { QueryRunner } from 'typeorm';
import { LifeErpGoalsHabits1793232000000 } from './migrations/1793232000000-life-erp-goals-habits';
import {
  createPostgresTestDatabase,
  describePostgres,
  POSTGRES_SETUP_TIMEOUT_MS,
  type PostgresTestDatabase,
} from './postgres-test-database.test-helpers';

describe('LifeErpGoalsHabits1793232000000', () => {
  const queryRunner = { query: jest.fn() } as unknown as QueryRunner;
  const sql = () => (queryRunner.query as jest.Mock).mock.calls[0][0] as string;

  beforeEach(() => jest.clearAllMocks());

  it('gives metrics a target, a habit and planned days, and adds the goals', async () => {
    await new LifeErpGoalsHabits1793232000000().up(queryRunner);

    expect(sql()).toContain('ADD COLUMN target NUMERIC(20,6) NULL');
    expect(sql()).toContain("CHECK (NOT habit OR (type = 'boolean' AND frequency IN ('day', 'week')))");
    expect(sql()).toContain("ADD COLUMN planned_days SMALLINT[] NOT NULL DEFAULT '{}'");
    expect(sql()).toContain('CREATE TABLE life_goals');
    expect(sql()).toContain('user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE');
    expect(sql()).toContain('metric_id INTEGER NULL REFERENCES life_metrics(id) ON DELETE CASCADE');
    expect(sql()).toContain('CREATE INDEX idx_life_goals_user ON life_goals(user_id, id)');
  });

  it('takes the goals and the new columns back', async () => {
    await new LifeErpGoalsHabits1793232000000().down(queryRunner);

    expect(sql()).toContain('DROP TABLE IF EXISTS life_goals');
    expect(sql()).toContain('DROP COLUMN IF EXISTS planned_days');
    expect(sql()).toContain('DROP COLUMN IF EXISTS target');
  });
});

describePostgres('LifeErpGoalsHabits1793232000000 on PostgreSQL', () => {
  let database: PostgresTestDatabase;

  beforeAll(async () => {
    database = await createPostgresTestDatabase();
  }, POSTGRES_SETUP_TIMEOUT_MS);
  afterAll(async () => { await database?.drop(); });

  const query = (sql: string, parameters: unknown[] = []) => database.dataSource.query(sql, parameters);
  const one = async (sql: string, parameters: unknown[]) => ((await query(sql, parameters)) as { id: number }[])[0].id;
  const metric = (areaId: number, columns: string, values: string) =>
    query(`INSERT INTO life_metrics (area_id, name, ${columns}) VALUES ($1, md5(random()::text), ${values})`, [areaId]);

  it('keeps targets, habits and planned days on the metrics that take them, goals on one subject, and goes down and up again', async () => {
    const userId = await one(`INSERT INTO users (username, email) VALUES ('goals', 'goals@example.com') RETURNING id`, []);
    const areaId = await one(`INSERT INTO life_areas (user_id, name) VALUES ($1, 'Health') RETURNING id`, [userId]);
    const logId = await one(`INSERT INTO life_logs (area_id, name) VALUES ($1, 'Books') RETURNING id`, [areaId]);
    const fieldId = await one(`INSERT INTO life_log_fields (log_id, name, type) VALUES ($1, 'Pages', 'number') RETURNING id`, [logId]);
    const happiness = await one(
      `INSERT INTO life_metrics (area_id, name, type, frequency, direction, target) VALUES ($1, 'Happiness', 'rating', 'month', 'higher', 4) RETURNING id`,
      [areaId],
    );
    await metric(areaId, 'type, frequency, habit', "'boolean', 'day', TRUE");
    await metric(areaId, 'type, frequency, planned_days', "'number', 'month', '{1,3,5}'");
    await metric(areaId, 'type, frequency, planned_days', "'boolean', 'day', '{6,7}'");
    await expect(metric(areaId, 'type, frequency, direction, target', "'rating', 'month', 'neutral', 3")).rejects.toThrow(/chk_life_metrics_target/);
    await expect(metric(areaId, 'type, frequency, target', "'boolean', 'day', 1")).rejects.toThrow(/chk_life_metrics_target/);
    await expect(metric(areaId, 'type, frequency, habit', "'boolean', 'month', TRUE")).rejects.toThrow(/chk_life_metrics_habit/);
    await expect(metric(areaId, 'type, frequency, planned_days', "'rating', 'month', '{1}'")).rejects.toThrow(/chk_life_metrics_planned_days/);
    await expect(metric(areaId, 'type, frequency, planned_days', "'number', 'day', '{1}'")).rejects.toThrow(/chk_life_metrics_planned_days/);
    await expect(metric(areaId, 'type, frequency, planned_days', "'number', 'month', '{8}'")).rejects.toThrow(/chk_life_metrics_planned_days/);

    const goal = (columns: string, values: string) => query(`INSERT INTO life_goals (user_id, ${columns}) VALUES ($1, ${values})`, [userId]);
    await goal('metric_id, measure, comparison, target, span', `${happiness}, 'average', 'at_least', 4, 'year'`);
    await goal('log_id, measure, comparison, target, span, starts_on, ends_on', `${logId}, 'count', 'at_least', 20, 'dates', '2026-01-01', '2026-12-31'`);
    await goal('log_id, log_field_id, measure, comparison, target, span', `${logId}, ${fieldId}, 'total', 'at_least', 5000, 'year'`);
    await expect(goal('measure, comparison, target, span', `'count', 'at_least', 1, 'year'`)).rejects.toThrow(/chk_life_goals_subject/);
    await expect(goal('metric_id, log_id, measure, comparison, target, span', `${happiness}, ${logId}, 'count', 'at_least', 1, 'year'`))
      .rejects.toThrow(/chk_life_goals_subject/);
    await expect(goal('log_id, measure, comparison, target, span', `${logId}, 'total', 'at_least', 1, 'year'`)).rejects.toThrow(/chk_life_goals_log_field/);
    await expect(goal('metric_id, log_field_id, measure, comparison, target, span', `${happiness}, ${fieldId}, 'total', 'at_least', 1, 'year'`))
      .rejects.toThrow(/chk_life_goals_metric_field/);
    await expect(goal('metric_id, measure, comparison, target, span', `${happiness}, 'average', 'at_least', 4, 'dates'`)).rejects.toThrow(/chk_life_goals_dates/);
    await expect(goal('metric_id, measure, comparison, target, span, starts_on, ends_on', `${happiness}, 'average', 'at_least', 4, 'year', '2026-01-01', '2026-02-01'`))
      .rejects.toThrow(/chk_life_goals_dates/);
    await expect(goal('metric_id, measure, comparison, target, span', `${happiness}, 'median', 'at_least', 4, 'year'`)).rejects.toThrow(/chk_life_goals_measure/);

    // A goal goes with its field, its log and its metric
    await query('DELETE FROM life_log_fields WHERE id = $1', [fieldId]);
    expect(await query('SELECT COUNT(*)::int AS count FROM life_goals')).toEqual([{ count: 2 }]);
    await query('DELETE FROM life_metrics WHERE id = $1', [happiness]);
    expect(await query('SELECT COUNT(*)::int AS count FROM life_goals')).toEqual([{ count: 1 }]);

    const runner = database.dataSource.createQueryRunner();
    try {
      await new LifeErpGoalsHabits1793232000000().down(runner);
      expect(await runner.hasTable('life_goals')).toBe(false);
      expect(await runner.hasColumn('life_metrics', 'habit')).toBe(false);
      await new LifeErpGoalsHabits1793232000000().up(runner);
      expect(await runner.hasColumn('life_metrics', 'planned_days')).toBe(true);
    } finally {
      await runner.release();
    }
    await goal('log_id, measure, comparison, target, span', `${logId}, 'count', 'at_least', 20, 'year'`);
    await query('DELETE FROM users WHERE id = $1', [userId]);
    expect(await query('SELECT id FROM life_goals')).toEqual([]);
  });
});
