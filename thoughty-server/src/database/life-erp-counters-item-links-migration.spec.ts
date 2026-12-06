import type { QueryRunner } from 'typeorm';
import { LifeErpCountersItemLinks1792886400000 } from './migrations/1792886400000-life-erp-counters-item-links';
import {
  createPostgresTestDatabase,
  describePostgres,
  POSTGRES_SETUP_TIMEOUT_MS,
  type PostgresTestDatabase,
} from './postgres-test-database.test-helpers';

describe('LifeErpCountersItemLinks1792886400000', () => {
  const queryRunner = { query: jest.fn() } as unknown as QueryRunner;
  const sql = () => (queryRunner.query as jest.Mock).mock.calls[0][0] as string;

  beforeEach(() => jest.clearAllMocks());

  it('gives counters their sources, links entries to log items and keeps the check-ins’ reflections', async () => {
    await new LifeErpCountersItemLinks1792886400000().up(queryRunner);

    expect(sql()).toContain("ADD COLUMN counter_tags TEXT[] NOT NULL DEFAULT '{}'");
    expect(sql()).toContain("ADD COLUMN counter_person_ids INTEGER[] NOT NULL DEFAULT '{}'");
    expect(sql()).toContain('ADD COLUMN log_item_id INTEGER NULL REFERENCES life_log_items(id) ON DELETE CASCADE');
    expect(sql()).toContain('CONSTRAINT chk_life_entry_links_target CHECK');
    expect(sql()).toContain('CREATE UNIQUE INDEX uq_life_entry_links_item_entry');
    expect(sql()).toContain('CONSTRAINT uq_life_check_in_reflections_entry UNIQUE (entry_id)');
  });

  it('drops them, turning counters into numbers and leaving out the item links', async () => {
    await new LifeErpCountersItemLinks1792886400000().down(queryRunner);

    expect(sql()).toContain('DROP TABLE IF EXISTS life_check_in_reflections');
    expect(sql()).toContain('DELETE FROM life_entry_links WHERE log_item_id IS NOT NULL');
    expect(sql()).toContain("UPDATE life_metrics SET type = 'number' WHERE type = 'counter'");
    expect(sql()).toContain('DROP COLUMN IF EXISTS counter_tags');
  });
});

describePostgres('LifeErpCountersItemLinks1792886400000 on PostgreSQL', () => {
  let database: PostgresTestDatabase;

  beforeAll(async () => {
    database = await createPostgresTestDatabase();
  }, POSTGRES_SETUP_TIMEOUT_MS);
  afterAll(async () => { await database?.drop(); });

  const query = (sql: string, parameters: unknown[] = []) => database.dataSource.query(sql, parameters);
  const one = async (sql: string, parameters: unknown[]) => ((await query(sql, parameters)) as { id: number }[])[0].id;

  it('links an entry to a value or an item, never both, keeps one reflection per entry, and goes down and up again', async () => {
    const userId = await one(`INSERT INTO users (username, email) VALUES ('counters', 'counters@example.com') RETURNING id`, []);
    const areaId = await one(`INSERT INTO life_areas (user_id, name) VALUES ($1, 'Socials') RETURNING id`, [userId]);
    const metricId = await one(
      `INSERT INTO life_metrics (area_id, name, type, frequency, min_value, counter_tags, counter_groups)
       VALUES ($1, 'Friend events', 'counter', 'month', 0, '{friends}', '{Family}') RETURNING id`,
      [areaId],
    );
    const logId = await one(`INSERT INTO life_logs (area_id, name) VALUES ($1, 'Trips') RETURNING id`, [areaId]);
    const itemId = await one(`INSERT INTO life_log_items (log_id, title) VALUES ($1, 'Lisbon') RETURNING id`, [logId]);
    const entryId = await one(`INSERT INTO entries (user_id, date, content) VALUES ($1, '2026-03-04', 'Trip notes') RETURNING id`, [userId]);

    expect(await query('SELECT counter_tags, counter_person_ids FROM life_metrics WHERE id = $1', [metricId]))
      .toEqual([{ counter_tags: ['friends'], counter_person_ids: [] }]);
    await query('INSERT INTO life_entry_links (entry_id, log_item_id) VALUES ($1, $2)', [entryId, itemId]);
    await expect(query('INSERT INTO life_entry_links (entry_id, log_item_id) VALUES ($1, $2)', [entryId, itemId]))
      .rejects.toThrow(/uq_life_entry_links_item_entry/);
    await expect(query(`INSERT INTO life_entry_links (entry_id, metric_id, period_start, log_item_id) VALUES ($1, $2, '2026-03-01', $3)`, [entryId, metricId, itemId]))
      .rejects.toThrow(/chk_life_entry_links_target/);
    await expect(query('INSERT INTO life_entry_links (entry_id, metric_id) VALUES ($1, $2)', [entryId, metricId]))
      .rejects.toThrow(/chk_life_entry_links_target/);
    await query(`INSERT INTO life_check_in_reflections (user_id, entry_id, day) VALUES ($1, $2, '2026-12-06')`, [userId, entryId]);
    await expect(query(`INSERT INTO life_check_in_reflections (user_id, entry_id, day) VALUES ($1, $2, '2026-12-07')`, [userId, entryId]))
      .rejects.toThrow(/uq_life_check_in_reflections_entry/);

    // Deleting the item takes its links; deleting the entry its reflection
    await query('DELETE FROM life_log_items WHERE id = $1', [itemId]);
    expect(await query('SELECT id FROM life_entry_links')).toEqual([]);
    await query('DELETE FROM entries WHERE id = $1', [entryId]);
    expect(await query('SELECT id FROM life_check_in_reflections')).toEqual([]);

    const runner = database.dataSource.createQueryRunner();
    try {
      await new LifeErpCountersItemLinks1792886400000().down(runner);
      expect(await runner.hasTable('life_check_in_reflections')).toBe(false);
      expect(await runner.hasColumn('life_entry_links', 'log_item_id')).toBe(false);
      expect(await query('SELECT type FROM life_metrics WHERE id = $1', [metricId])).toEqual([{ type: 'number' }]);
      await new LifeErpCountersItemLinks1792886400000().up(runner);
      expect(await runner.hasColumn('life_metrics', 'counter_groups')).toBe(true);
    } finally {
      await runner.release();
    }
  });
});
