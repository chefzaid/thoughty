import type { QueryRunner } from 'typeorm';
import { LifeErpMoodMetrics1794009600000 } from './migrations/1794009600000-life-erp-mood-metrics';
import {
  createPostgresTestDatabase,
  describePostgres,
  POSTGRES_SETUP_TIMEOUT_MS,
  type PostgresTestDatabase,
} from './postgres-test-database.test-helpers';

describe('LifeErpMoodMetrics1794009600000', () => {
  const queryRunner = { query: jest.fn() } as unknown as QueryRunner;
  const sql = () => (queryRunner.query as jest.Mock).mock.calls[0][0] as string;

  beforeEach(() => jest.clearAllMocks());

  it('lets a metric be the journal’s mood', async () => {
    await new LifeErpMoodMetrics1794009600000().up(queryRunner);
    expect(sql()).toContain(`'log', 'mood')`);
  });

  it('turns mood metrics into ratings going down', async () => {
    await new LifeErpMoodMetrics1794009600000().down(queryRunner);
    expect(sql()).toContain(`UPDATE life_metrics SET type = 'rating' WHERE type = 'mood'`);
    expect(sql()).not.toContain(`'mood')`);
  });
});

describePostgres('LifeErpMoodMetrics1794009600000 on PostgreSQL', () => {
  let database: PostgresTestDatabase;

  beforeAll(async () => {
    database = await createPostgresTestDatabase();
  }, POSTGRES_SETUP_TIMEOUT_MS);
  afterAll(async () => { await database?.drop(); });

  const query = (sql: string, parameters: unknown[] = []) => database.dataSource.query(sql, parameters);
  const one = async (sql: string, parameters: unknown[]) => ((await query(sql, parameters)) as { id: number }[])[0].id;

  it('keeps a mood metric, a rating going down, and refuses one going up no more', async () => {
    const userId = await one(`INSERT INTO users (username, email) VALUES ('moods', 'moods@example.com') RETURNING id`, []);
    const areaId = await one(`INSERT INTO life_areas (user_id, name) VALUES ($1, 'Life') RETURNING id`, [userId]);
    await query(`INSERT INTO life_metrics (area_id, name, type, frequency, min_value, max_value) VALUES ($1, 'Mood', 'mood', 'month', 1, 5)`, [areaId]);

    const runner = database.dataSource.createQueryRunner();
    try {
      await new LifeErpMoodMetrics1794009600000().down(runner);
      expect(await query('SELECT type FROM life_metrics')).toEqual([{ type: 'rating' }]);
      await expect(query(`INSERT INTO life_metrics (area_id, name, type, frequency) VALUES ($1, 'Again', 'mood', 'month')`, [areaId]))
        .rejects.toThrow(/chk_life_metrics_type/);
      await new LifeErpMoodMetrics1794009600000().up(runner);
      await query(`INSERT INTO life_metrics (area_id, name, type, frequency) VALUES ($1, 'Again', 'mood', 'month')`, [areaId]);
    } finally {
      await runner.release();
    }
  });
});
