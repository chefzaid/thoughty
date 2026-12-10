import type { QueryRunner } from 'typeorm';
import { LifeErpTagWidgets1793923200000 } from './migrations/1793923200000-life-erp-tag-widgets';
import {
  createPostgresTestDatabase,
  describePostgres,
  POSTGRES_SETUP_TIMEOUT_MS,
  type PostgresTestDatabase,
} from './postgres-test-database.test-helpers';

describe('LifeErpTagWidgets1793923200000', () => {
  const queryRunner = { query: jest.fn() } as unknown as QueryRunner;
  const sql = () => (queryRunner.query as jest.Mock).mock.calls[0][0] as string;

  beforeEach(() => jest.clearAllMocks());

  it('lets a widget show the journal’s tags', async () => {
    await new LifeErpTagWidgets1793923200000().up(queryRunner);

    expect(sql()).toContain('DROP CONSTRAINT chk_life_dashboard_widgets_kind');
    expect(sql()).toContain(`'events', 'tags')`);
  });

  it('takes the tags widgets off before going back to the kinds before', async () => {
    await new LifeErpTagWidgets1793923200000().down(queryRunner);

    expect(sql()).toContain(`DELETE FROM life_dashboard_widgets WHERE kind = 'tags'`);
    expect(sql()).not.toContain(`'tags')`);
  });
});

describePostgres('LifeErpTagWidgets1793923200000 on PostgreSQL', () => {
  let database: PostgresTestDatabase;

  beforeAll(async () => {
    database = await createPostgresTestDatabase();
  }, POSTGRES_SETUP_TIMEOUT_MS);
  afterAll(async () => { await database?.drop(); });

  const query = (sql: string, parameters: unknown[] = []) => database.dataSource.query(sql, parameters);
  const one = async (sql: string, parameters: unknown[]) => ((await query(sql, parameters)) as { id: number }[])[0].id;

  it('keeps a tags widget without a metric, log, chart or span, and goes down and up again', async () => {
    const userId = await one(`INSERT INTO users (username, email) VALUES ('tags', 'tags@example.com') RETURNING id`, []);
    const dashboardId = await one(`INSERT INTO life_dashboards (user_id, name) VALUES ($1, 'Overview') RETURNING id`, [userId]);
    await query(`INSERT INTO life_dashboard_widgets (dashboard_id, kind) VALUES ($1, 'tags')`, [dashboardId]);
    await query(`INSERT INTO life_dashboard_widgets (dashboard_id, kind) VALUES ($1, 'moods')`, [dashboardId]);
    await expect(query(`INSERT INTO life_dashboard_widgets (dashboard_id, kind, span) VALUES ($1, 'tags', 'year')`, [dashboardId]))
      .rejects.toThrow(/chk_life_dashboard_widgets_span/);

    const runner = database.dataSource.createQueryRunner();
    try {
      await new LifeErpTagWidgets1793923200000().down(runner);
      expect(await query('SELECT kind FROM life_dashboard_widgets')).toEqual([{ kind: 'moods' }]);
      await expect(query(`INSERT INTO life_dashboard_widgets (dashboard_id, kind) VALUES ($1, 'tags')`, [dashboardId]))
        .rejects.toThrow(/chk_life_dashboard_widgets_kind/);
      await new LifeErpTagWidgets1793923200000().up(runner);
      await query(`INSERT INTO life_dashboard_widgets (dashboard_id, kind) VALUES ($1, 'tags')`, [dashboardId]);
    } finally {
      await runner.release();
    }
  });
});
