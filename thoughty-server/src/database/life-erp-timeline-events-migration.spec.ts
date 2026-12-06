import type { QueryRunner } from 'typeorm';
import { LifeErpTimelineEvents1793404800000 } from './migrations/1793404800000-life-erp-timeline-events';
import {
  createPostgresTestDatabase,
  describePostgres,
  POSTGRES_SETUP_TIMEOUT_MS,
  type PostgresTestDatabase,
} from './postgres-test-database.test-helpers';

describe('LifeErpTimelineEvents1793404800000', () => {
  const queryRunner = { query: jest.fn() } as unknown as QueryRunner;
  const sql = () => (queryRunner.query as jest.Mock).mock.calls[0][0] as string;

  beforeEach(() => jest.clearAllMocks());

  it('gives eras an area and a state, and adds the life events', async () => {
    await new LifeErpTimelineEvents1793404800000().up(queryRunner);

    expect(sql()).toContain('ADD COLUMN area_id INTEGER NULL REFERENCES life_areas(id) ON DELETE SET NULL');
    expect(sql()).toContain('ADD COLUMN state VARCHAR(50) NULL');
    expect(sql()).toContain('CREATE TABLE life_events');
    expect(sql()).toContain('entry_id INTEGER NOT NULL REFERENCES entries(id) ON DELETE CASCADE');
    expect(sql()).toContain('CHECK (impact BETWEEN -2 AND 2)');
    expect(sql()).toContain('CONSTRAINT uq_life_events_entry UNIQUE (entry_id)');
  });

  it('takes the events and the eras’ areas and states back', async () => {
    await new LifeErpTimelineEvents1793404800000().down(queryRunner);

    expect(sql()).toContain('DROP TABLE IF EXISTS life_events');
    expect(sql()).toContain('DROP COLUMN IF EXISTS state');
    expect(sql()).toContain('DROP COLUMN IF EXISTS area_id');
  });
});

describePostgres('LifeErpTimelineEvents1793404800000 on PostgreSQL', () => {
  let database: PostgresTestDatabase;

  beforeAll(async () => {
    database = await createPostgresTestDatabase();
  }, POSTGRES_SETUP_TIMEOUT_MS);
  afterAll(async () => { await database?.drop(); });

  const query = (sql: string, parameters: unknown[] = []) => database.dataSource.query(sql, parameters);
  const one = async (sql: string, parameters: unknown[]) => ((await query(sql, parameters)) as { id: number }[])[0].id;

  it('keeps states a formula can name, one mark per entry, impacts from -2 to 2, and goes down and up again', async () => {
    const userId = await one(`INSERT INTO users (username, email) VALUES ('timeline', 'timeline@example.com') RETURNING id`, []);
    const areaId = await one(`INSERT INTO life_areas (user_id, name) VALUES ($1, 'Socials') RETURNING id`, [userId]);
    const diaryId = await one(`INSERT INTO diaries (user_id, name) VALUES ($1, 'Journal') RETURNING id`, [userId]);
    const entryId = await one(`INSERT INTO entries (user_id, diary_id, date, content) VALUES ($1, $2, '2024-06-14', 'Moved') RETURNING id`, [userId, diaryId]);
    const eraId = await one(
      `INSERT INTO life_eras (user_id, name, start_date, area_id, state) VALUES ($1, 'With Sam', '2018-05-01', $2, 'In a relationship') RETURNING id`,
      [userId, areaId],
    );
    for (const state of ['', '  ', 'Say "hi"', 'A [b]', '{1}']) {
      await expect(query('UPDATE life_eras SET state = $2 WHERE id = $1', [eraId, state])).rejects.toThrow(/chk_life_eras_state/);
    }

    await query('INSERT INTO life_events (user_id, entry_id, area_id, impact) VALUES ($1, $2, $3, 2)', [userId, entryId, areaId]);
    await expect(query('INSERT INTO life_events (user_id, entry_id, impact) VALUES ($1, $2, 1)', [userId, entryId])).rejects.toThrow(/uq_life_events_entry/);
    await expect(query('UPDATE life_events SET impact = 3')).rejects.toThrow(/chk_life_events_impact/);

    // Deleting the area keeps the era and the event without one; the event goes with its entry
    await query('DELETE FROM life_areas WHERE id = $1', [areaId]);
    expect(await query('SELECT area_id AS "areaId", state FROM life_eras WHERE id = $1', [eraId])).toEqual([{ areaId: null, state: 'In a relationship' }]);
    expect(await query('SELECT area_id AS "areaId", impact FROM life_events')).toEqual([{ areaId: null, impact: 2 }]);
    await query('DELETE FROM entries WHERE id = $1', [entryId]);
    expect(await query('SELECT id FROM life_events')).toEqual([]);

    const runner = database.dataSource.createQueryRunner();
    try {
      await new LifeErpTimelineEvents1793404800000().down(runner);
      expect(await runner.hasTable('life_events')).toBe(false);
      expect(await runner.hasColumn('life_eras', 'state')).toBe(false);
      await new LifeErpTimelineEvents1793404800000().up(runner);
      expect(await runner.hasColumn('life_eras', 'area_id')).toBe(true);
    } finally {
      await runner.release();
    }
  });
});
