import type { QueryRunner } from 'typeorm';
import { LifeErpLinksCheckIns1792800000000 } from './migrations/1792800000000-life-erp-links-check-ins';
import {
  createPostgresTestDatabase,
  describePostgres,
  POSTGRES_SETUP_TIMEOUT_MS,
  type PostgresTestDatabase,
} from './postgres-test-database.test-helpers';

describe('LifeErpLinksCheckIns1792800000000', () => {
  const queryRunner = { query: jest.fn() } as unknown as QueryRunner;
  const sql = () => (queryRunner.query as jest.Mock).mock.calls[0][0] as string;

  beforeEach(() => jest.clearAllMocks());

  it('links areas to a diary and tags, asks metrics in check-ins, links entries to values and keeps the reminder', async () => {
    await new LifeErpLinksCheckIns1792800000000().up(queryRunner);

    expect(sql()).toContain('ADD COLUMN diary_id INTEGER NULL REFERENCES diaries(id) ON DELETE SET NULL');
    expect(sql()).toContain("ADD COLUMN tags TEXT[] NOT NULL DEFAULT '{}'");
    expect(sql()).toContain('ADD COLUMN check_in BOOLEAN NOT NULL DEFAULT TRUE');
    expect(sql()).toContain('entry_id INTEGER NOT NULL REFERENCES entries(id) ON DELETE CASCADE');
    expect(sql()).toContain('CONSTRAINT uq_life_entry_links_metric_period_entry UNIQUE (metric_id, period_start, entry_id)');
    expect(sql()).toContain('CHECK (delivery_hour BETWEEN 0 AND 23)');
    expect(sql()).toContain('WHERE enabled OR push');
  });

  it('drops the tables and columns', async () => {
    await new LifeErpLinksCheckIns1792800000000().down(queryRunner);

    expect(sql()).toContain('DROP TABLE IF EXISTS life_entry_links');
    expect(sql()).toContain('DROP COLUMN IF EXISTS check_in');
    expect(sql()).toContain('DROP COLUMN IF EXISTS diary_id');
  });
});

describePostgres('LifeErpLinksCheckIns1792800000000 on PostgreSQL', () => {
  let database: PostgresTestDatabase;

  beforeAll(async () => {
    database = await createPostgresTestDatabase();
  }, POSTGRES_SETUP_TIMEOUT_MS);
  afterAll(async () => { await database?.drop(); });

  const query = (sql: string, parameters: unknown[] = []) => database.dataSource.query(sql, parameters);
  const one = async (sql: string, parameters: unknown[]) => ((await query(sql, parameters)) as { id: number }[])[0].id;

  it('links an entry to a value once, lets either side take the link, and goes down and up again', async () => {
    const userId = await one(`INSERT INTO users (username, email) VALUES ('links', 'links@example.com') RETURNING id`, []);
    const diaryId = await one(`INSERT INTO diaries (user_id, name) VALUES ($1, 'Health notes') RETURNING id`, [userId]);
    const areaId = await one(`INSERT INTO life_areas (user_id, name, diary_id, tags) VALUES ($1, 'Health', $2, '{sport}') RETURNING id`, [userId, diaryId]);
    const metricId = await one(`INSERT INTO life_metrics (area_id, name, type, frequency) VALUES ($1, 'Sleep', 'rating', 'month') RETURNING id`, [areaId]);
    const entryId = await one(`INSERT INTO entries (user_id, diary_id, date, content) VALUES ($1, $2, '2026-03-04', 'Slept badly') RETURNING id`, [userId, diaryId]);
    await query(`INSERT INTO life_entry_links (entry_id, metric_id, period_start) VALUES ($1, $2, '2026-03-01')`, [entryId, metricId]);

    expect(await query('SELECT check_in FROM life_metrics WHERE id = $1', [metricId])).toEqual([{ check_in: true }]);
    await expect(query(`INSERT INTO life_entry_links (entry_id, metric_id, period_start) VALUES ($1, $2, '2026-03-01')`, [entryId, metricId]))
      .rejects.toThrow(/uq_life_entry_links_metric_period_entry/);
    await expect(query(`INSERT INTO life_check_in_reminders (user_id, delivery_hour, time_zone, next_send_at) VALUES ($1, 24, 'UTC', now())`, [userId]))
      .rejects.toThrow(/chk_life_check_in_reminders_hour/);

    // Deleting the entry takes its links; deleting the diary lets the area's link go
    await query('DELETE FROM entries WHERE id = $1', [entryId]);
    await query('DELETE FROM diaries WHERE id = $1', [diaryId]);
    expect(await query('SELECT diary_id, tags FROM life_areas WHERE id = $1', [areaId])).toEqual([{ diary_id: null, tags: ['sport'] }]);
    expect(await query('SELECT id FROM life_entry_links')).toEqual([]);

    const runner = database.dataSource.createQueryRunner();
    try {
      await new LifeErpLinksCheckIns1792800000000().down(runner);
      expect(await runner.hasTable('life_entry_links')).toBe(false);
      expect(await runner.hasColumn('life_areas', 'tags')).toBe(false);
      await new LifeErpLinksCheckIns1792800000000().up(runner);
      expect(await runner.hasTable('life_check_in_reminders')).toBe(true);
    } finally {
      await runner.release();
    }
  });
});
