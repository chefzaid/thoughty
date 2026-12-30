import type { QueryRunner } from 'typeorm';
import { LifeErpDashboardsScores1793318400000 } from './migrations/1793318400000-life-erp-dashboards-scores';
import {
  createPostgresTestDatabase,
  describePostgres,
  POSTGRES_SETUP_TIMEOUT_MS,
  type PostgresTestDatabase,
} from './postgres-test-database.test-helpers';

describe('LifeErpDashboardsScores1793318400000', () => {
  const queryRunner = { query: jest.fn() } as unknown as QueryRunner;
  const sql = () => (queryRunner.query as jest.Mock).mock.calls[0][0] as string;

  beforeEach(() => jest.clearAllMocks());

  it('gives areas and metrics a score weight, and adds the dashboards and their widgets', async () => {
    await new LifeErpDashboardsScores1793318400000().up(queryRunner);

    expect(sql()).toContain('ADD COLUMN score_weight SMALLINT NOT NULL DEFAULT 1');
    expect(sql()).toContain('CHECK (score_weight BETWEEN 0 AND 10)');
    expect(sql()).toContain('CREATE TABLE life_dashboards');
    expect(sql()).toContain('user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE');
    expect(sql()).toContain('dashboard_id INTEGER NOT NULL REFERENCES life_dashboards(id) ON DELETE CASCADE');
    expect(sql()).toContain('metric_id INTEGER NULL REFERENCES life_metrics(id) ON DELETE CASCADE');
    expect(sql()).toContain('CREATE INDEX idx_life_dashboard_widgets_dashboard ON life_dashboard_widgets(dashboard_id, position)');
  });

  it('takes the dashboards and the weights back', async () => {
    await new LifeErpDashboardsScores1793318400000().down(queryRunner);

    expect(sql()).toContain('DROP TABLE IF EXISTS life_dashboard_widgets');
    expect(sql()).toContain('DROP TABLE IF EXISTS life_dashboards');
    expect(sql()).toContain('DROP COLUMN IF EXISTS score_weight');
  });
});

describePostgres('LifeErpDashboardsScores1793318400000 on PostgreSQL', () => {
  let database: PostgresTestDatabase;

  beforeAll(async () => {
    database = await createPostgresTestDatabase();
  }, POSTGRES_SETUP_TIMEOUT_MS);
  afterAll(async () => { await database?.drop(); });

  const query = (sql: string, parameters: unknown[] = []) => database.dataSource.query(sql, parameters);
  const one = async (sql: string, parameters: unknown[]) => ((await query(sql, parameters)) as { id: number }[])[0].id;
  const count = async (table: string) => ((await query(`SELECT COUNT(*)::int AS count FROM ${table}`)) as { count: number }[])[0].count;

  it('keeps weights from 0 to 10, each widget with what its kind shows, and goes down and up again', async () => {
    const userId = await one(`INSERT INTO users (username, email) VALUES ('dashboards', 'dashboards@example.com') RETURNING id`, []);
    const areaId = await one(`INSERT INTO life_areas (user_id, name) VALUES ($1, 'Health') RETURNING id`, [userId]);
    const metricId = await one(`INSERT INTO life_metrics (area_id, name, type, frequency) VALUES ($1, 'Mood', 'rating', 'month') RETURNING id`, [areaId]);
    const logId = await one(`INSERT INTO life_logs (area_id, name) VALUES ($1, 'Books') RETURNING id`, [areaId]);
    expect(await query('SELECT score_weight AS weight FROM life_areas WHERE id = $1', [areaId])).toEqual([{ weight: 1 }]);
    expect(await query('SELECT score_weight AS weight FROM life_metrics WHERE id = $1', [metricId])).toEqual([{ weight: 1 }]);
    await query('UPDATE life_metrics SET score_weight = 0 WHERE id = $1', [metricId]);
    await expect(query('UPDATE life_areas SET score_weight = 11 WHERE id = $1', [areaId])).rejects.toThrow(/chk_life_areas_score_weight/);
    await expect(query('UPDATE life_metrics SET score_weight = -1 WHERE id = $1', [metricId])).rejects.toThrow(/chk_life_metrics_score_weight/);

    const dashboardId = await one(`INSERT INTO life_dashboards (user_id, name) VALUES ($1, 'Overview') RETURNING id`, [userId]);
    const widget = (columns: string, values: string) =>
      query(`INSERT INTO life_dashboard_widgets (dashboard_id, ${columns}) VALUES ($1, ${values})`, [dashboardId]);
    await widget('kind, metric_id, chart', `'metric', ${metricId}, 'line'`);
    await widget('kind, metric_id', `'latest', ${metricId}`);
    await widget('kind, chart, span', `'scores', 'heatmap', 'month'`);
    await widget('kind, span', `'wheel', 'year'`);
    await widget('kind, log_id', `'log', ${logId}`);
    await widget('kind', `'goals'`);
    await expect(widget('kind', `'clock'`)).rejects.toThrow(/chk_life_dashboard_widgets_kind/);
    await expect(widget('kind, chart', `'metric', 'line'`)).rejects.toThrow(/chk_life_dashboard_widgets_metric/);
    await expect(widget('kind, metric_id', `'goals', ${metricId}`)).rejects.toThrow(/chk_life_dashboard_widgets_metric/);
    await expect(widget('kind', `'log'`)).rejects.toThrow(/chk_life_dashboard_widgets_log/);
    await expect(widget('kind, metric_id', `'metric', ${metricId}`)).rejects.toThrow(/chk_life_dashboard_widgets_chart/);
    await expect(widget('kind, chart, span', `'scores', 'radar', 'month'`)).rejects.toThrow(/chk_life_dashboard_widgets_chart_kind/);
    await expect(widget('kind, chart', `'scores', 'line'`)).rejects.toThrow(/chk_life_dashboard_widgets_span/);
    await expect(widget('kind, span', `'activity', 'year'`)).rejects.toThrow(/chk_life_dashboard_widgets_span/);

    // A widget goes with its log and its metric, and the dashboards with their writer
    await query('DELETE FROM life_logs WHERE id = $1', [logId]);
    expect(await count('life_dashboard_widgets')).toBe(5);
    await query('DELETE FROM life_metrics WHERE id = $1', [metricId]);
    expect(await count('life_dashboard_widgets')).toBe(3);

    const runner = database.dataSource.createQueryRunner();
    try {
      await new LifeErpDashboardsScores1793318400000().down(runner);
      expect(await runner.hasTable('life_dashboards')).toBe(false);
      expect(await runner.hasColumn('life_areas', 'score_weight')).toBe(false);
      await new LifeErpDashboardsScores1793318400000().up(runner);
      expect(await runner.hasColumn('life_metrics', 'score_weight')).toBe(true);
    } finally {
      await runner.release();
    }
    await one(`INSERT INTO life_dashboards (user_id, name) VALUES ($1, 'Money') RETURNING id`, [userId]);
    await query('DELETE FROM users WHERE id = $1', [userId]);
    expect(await count('life_dashboards')).toBe(0);
  });
});
