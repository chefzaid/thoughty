import type { QueryRunner } from 'typeorm';
import { LifeErpLogs1792713600000 } from './migrations/1792713600000-life-erp-logs';
import { LifeErpCountersItemLinks1792886400000 } from './migrations/1792886400000-life-erp-counters-item-links';
import { LifeErpRollupsLogFeeds1793145600000 } from './migrations/1793145600000-life-erp-rollups-log-feeds';
import { LifeErpGoalsHabits1793232000000 } from './migrations/1793232000000-life-erp-goals-habits';
import { LifeErpDashboardsScores1793318400000 } from './migrations/1793318400000-life-erp-dashboards-scores';
import { LifeErpLogFeedFilter1794528000000 } from './migrations/1794528000000-life-erp-log-feed-filter';
import { LifeErpAreaPeriodNotes1794614400000 } from './migrations/1794614400000-life-erp-area-period-notes';
import {
  createPostgresTestDatabase,
  describePostgres,
  POSTGRES_SETUP_TIMEOUT_MS,
  type PostgresTestDatabase,
} from './postgres-test-database.test-helpers';

describe('LifeErpLogs1792713600000', () => {
  const queryRunner = { query: jest.fn() } as unknown as QueryRunner;
  const sql = () => (queryRunner.query as jest.Mock).mock.calls[0][0] as string;

  beforeEach(() => jest.clearAllMocks());

  it('adds logs, their fields, items and the items’ typed values, each going with its parent', async () => {
    await new LifeErpLogs1792713600000().up(queryRunner);

    expect(sql()).toContain('area_id INTEGER NOT NULL REFERENCES life_areas(id) ON DELETE CASCADE');
    expect(sql()).toContain('CREATE UNIQUE INDEX uq_life_logs_area_name ON life_logs(area_id, LOWER(name))');
    expect(sql()).toContain('CREATE UNIQUE INDEX uq_life_log_fields_log_name ON life_log_fields(log_id, LOWER(name))');
    expect(sql()).toContain("CHECK (status IN ('wishlist', 'planned', 'in_progress', 'done', 'abandoned'))");
    expect(sql()).toContain('CHECK (num_nonnulls(number_value, choice_value, text_value, date_value) = 1)');
    expect(sql()).toContain('CONSTRAINT uq_life_log_item_values_item_field UNIQUE (item_id, field_id)');
  });

  it('drops the tables children first', async () => {
    await new LifeErpLogs1792713600000().down(queryRunner);

    expect(sql().indexOf('DROP TABLE life_log_item_values')).toBeLessThan(sql().indexOf('DROP TABLE life_log_items'));
    expect(sql().indexOf('DROP TABLE life_log_fields')).toBeLessThan(sql().indexOf('DROP TABLE life_logs'));
  });
});

describePostgres('LifeErpLogs1792713600000 on PostgreSQL', () => {
  let database: PostgresTestDatabase;

  beforeAll(async () => {
    database = await createPostgresTestDatabase();
  }, POSTGRES_SETUP_TIMEOUT_MS);
  afterAll(async () => { await database?.drop(); });

  const one = async (sql: string, parameters: unknown[]) => ((await database.dataSource.query(sql, parameters)) as { id: number }[])[0].id;

  it('holds one value per item and field, an end only after a start, and goes down and up again', async () => {
    const userId = await one(`INSERT INTO users (username, email) VALUES ('logs', 'logs@example.com') RETURNING id`, []);
    const areaId = await one(`INSERT INTO life_areas (user_id, name) VALUES ($1, 'Travels') RETURNING id`, [userId]);
    const logId = await one(`INSERT INTO life_logs (area_id, name) VALUES ($1, 'Trips') RETURNING id`, [areaId]);
    const fieldId = await one(`INSERT INTO life_log_fields (log_id, name, type) VALUES ($1, 'Country', 'text') RETURNING id`, [logId]);
    const itemId = await one(`INSERT INTO life_log_items (log_id, title, occurred_on, ended_on) VALUES ($1, 'Lisbon', '2024-05-10', '2024-05-14') RETURNING id`, [logId]);
    await database.dataSource.query(`INSERT INTO life_log_item_values (item_id, field_id, text_value) VALUES ($1, $2, 'Portugal')`, [itemId, fieldId]);

    const query = (sql: string, parameters: unknown[]) => database.dataSource.query(sql, parameters);
    await expect(query(`INSERT INTO life_logs (area_id, name) VALUES ($1, 'TRIPS')`, [areaId])).rejects.toThrow(/uq_life_logs_area_name/);
    await expect(query(`INSERT INTO life_log_fields (log_id, name, type) VALUES ($1, 'Mood', 'colour')`, [logId])).rejects.toThrow(/chk_life_log_fields_type/);
    await expect(query(`INSERT INTO life_log_items (log_id, title, status) VALUES ($1, 'Rome', 'someday')`, [logId])).rejects.toThrow(/chk_life_log_items_status/);
    await expect(query(`INSERT INTO life_log_items (log_id, title, ended_on) VALUES ($1, 'Rome', '2024-01-01')`, [logId])).rejects.toThrow(/chk_life_log_items_dates/);
    await expect(query(`INSERT INTO life_log_item_values (item_id, field_id, text_value) VALUES ($1, $2, 'Spain')`, [itemId, fieldId])).rejects.toThrow(/uq_life_log_item_values_item_field/);
    const other = await one(`INSERT INTO life_log_items (log_id, title) VALUES ($1, 'Rome') RETURNING id`, [logId]);
    await expect(query(`INSERT INTO life_log_item_values (item_id, field_id, text_value, number_value) VALUES ($1, $2, 'Italy', 3)`, [other, fieldId])).rejects.toThrow(/chk_life_log_item_values_kind/);
    await expect(query(`INSERT INTO life_log_item_values (item_id, field_id) VALUES ($1, $2)`, [other, fieldId])).rejects.toThrow(/chk_life_log_item_values_kind/);

    // Deleting the area takes everything below it
    await query('DELETE FROM life_areas WHERE id = $1', [areaId]);
    expect(await query('SELECT id FROM life_log_item_values', [])).toEqual([]);

    const runner = database.dataSource.createQueryRunner();
    try {
      // The log metrics (slice 10), log feed filters, area period notes, and the entries' links to items (slice 8) hang from the logs: they go first and come back last
      await new LifeErpAreaPeriodNotes1794614400000().down(runner);
      await new LifeErpLogFeedFilter1794528000000().down(runner);
      await new LifeErpDashboardsScores1793318400000().down(runner);
      await new LifeErpGoalsHabits1793232000000().down(runner);
      await new LifeErpRollupsLogFeeds1793145600000().down(runner);
      await new LifeErpCountersItemLinks1792886400000().down(runner);
      await new LifeErpLogs1792713600000().down(runner);
      expect(await runner.hasTable('life_logs')).toBe(false);
      await new LifeErpLogs1792713600000().up(runner);
      await new LifeErpCountersItemLinks1792886400000().up(runner);
      await new LifeErpRollupsLogFeeds1793145600000().up(runner);
      await new LifeErpGoalsHabits1793232000000().up(runner);
      await new LifeErpDashboardsScores1793318400000().up(runner);
      await new LifeErpLogFeedFilter1794528000000().up(runner);
      await new LifeErpAreaPeriodNotes1794614400000().up(runner);
      expect(await runner.hasColumn('life_log_item_values', 'date_value')).toBe(true);
    } finally {
      await runner.release();
    }
  });
});
