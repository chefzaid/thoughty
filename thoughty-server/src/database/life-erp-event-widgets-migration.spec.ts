import type { QueryRunner } from 'typeorm';
import { LifeErpEventWidgets1793491200000 } from './migrations/1793491200000-life-erp-event-widgets';
import {
  createPostgresTestDatabase,
  describePostgres,
  POSTGRES_SETUP_TIMEOUT_MS,
  type PostgresTestDatabase,
} from './postgres-test-database.test-helpers';

describe('LifeErpEventWidgets1793491200000', () => {
  const queryRunner = { query: jest.fn() } as unknown as QueryRunner;
  const sql = () => (queryRunner.query as jest.Mock).mock.calls[0][0] as string;

  beforeEach(() => jest.clearAllMocks());

  it('lets a widget show the life events', async () => {
    await new LifeErpEventWidgets1793491200000().up(queryRunner);

    expect(sql()).toContain('DROP CONSTRAINT chk_life_dashboard_widgets_kind');
    expect(sql()).toContain(`'moods', 'events')`);
  });

  it('takes the events widgets off before going back to the kinds before', async () => {
    await new LifeErpEventWidgets1793491200000().down(queryRunner);

    expect(sql()).toContain(`DELETE FROM life_dashboard_widgets WHERE kind = 'events'`);
    expect(sql()).not.toContain(`'events')`);
  });
});

describePostgres('LifeErpEventWidgets1793491200000 on PostgreSQL', () => {
  let database: PostgresTestDatabase;

  beforeAll(async () => {
    database = await createPostgresTestDatabase();
  }, POSTGRES_SETUP_TIMEOUT_MS);
  afterAll(async () => { await database?.drop(); });

  const query = (sql: string, parameters: unknown[] = []) => database.dataSource.query(sql, parameters);
  const one = async (sql: string, parameters: unknown[]) => ((await query(sql, parameters)) as { id: number }[])[0].id;

  it('keeps an events widget without a metric, log, chart or span, and goes down and up again', async () => {
    const userId = await one(`INSERT INTO users (username, email) VALUES ('events', 'events@example.com') RETURNING id`, []);
    const dashboardId = await one(`INSERT INTO life_dashboards (user_id, name) VALUES ($1, 'Overview') RETURNING id`, [userId]);
    await query(`INSERT INTO life_dashboard_widgets (dashboard_id, kind) VALUES ($1, 'events')`, [dashboardId]);
    await query(`INSERT INTO life_dashboard_widgets (dashboard_id, kind) VALUES ($1, 'moods')`, [dashboardId]);
    await expect(query(`INSERT INTO life_dashboard_widgets (dashboard_id, kind, span) VALUES ($1, 'events', 'year')`, [dashboardId]))
      .rejects.toThrow(/chk_life_dashboard_widgets_span/);

    const runner = database.dataSource.createQueryRunner();
    try {
      await new LifeErpEventWidgets1793491200000().down(runner);
      expect(await query('SELECT kind FROM life_dashboard_widgets')).toEqual([{ kind: 'moods' }]);
      await expect(query(`INSERT INTO life_dashboard_widgets (dashboard_id, kind) VALUES ($1, 'events')`, [dashboardId]))
        .rejects.toThrow(/chk_life_dashboard_widgets_kind/);
      await new LifeErpEventWidgets1793491200000().up(runner);
      await query(`INSERT INTO life_dashboard_widgets (dashboard_id, kind) VALUES ($1, 'events')`, [dashboardId]);
    } finally {
      await runner.release();
    }
  });
});
