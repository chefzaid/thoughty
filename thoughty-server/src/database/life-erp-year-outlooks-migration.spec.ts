import type { QueryRunner } from 'typeorm';
import { LifeErpYearOutlooks1793577600000 } from './migrations/1793577600000-life-erp-year-outlooks';
import {
  createPostgresTestDatabase,
  describePostgres,
  POSTGRES_SETUP_TIMEOUT_MS,
  type PostgresTestDatabase,
} from './postgres-test-database.test-helpers';

describe('LifeErpYearOutlooks1793577600000', () => {
  const queryRunner = { query: jest.fn() } as unknown as QueryRunner;
  const sql = () => (queryRunner.query as jest.Mock).mock.calls[0][0] as string;

  beforeEach(() => jest.clearAllMocks());

  it('keeps each year’s hope and intentions per area and for the life as a whole', async () => {
    await new LifeErpYearOutlooks1793577600000().up(queryRunner);

    expect(sql()).toContain('CREATE TABLE life_year_outlooks');
    expect(sql()).toContain('area_id INTEGER NULL REFERENCES life_areas(id) ON DELETE CASCADE');
    expect(sql()).toContain('CHECK (hope BETWEEN 0 AND 10)');
    expect(sql()).toContain('CREATE UNIQUE INDEX uq_life_year_outlooks ON life_year_outlooks(user_id, year, COALESCE(area_id, 0))');
  });

  it('takes them back', async () => {
    await new LifeErpYearOutlooks1793577600000().down(queryRunner);

    expect(sql()).toContain('DROP TABLE IF EXISTS life_year_outlooks');
  });
});

describePostgres('LifeErpYearOutlooks1793577600000 on PostgreSQL', () => {
  let database: PostgresTestDatabase;

  beforeAll(async () => {
    database = await createPostgresTestDatabase();
  }, POSTGRES_SETUP_TIMEOUT_MS);
  afterAll(async () => { await database?.drop(); });

  const query = (sql: string, parameters: unknown[] = []) => database.dataSource.query(sql, parameters);
  const one = async (sql: string, parameters: unknown[]) => ((await query(sql, parameters)) as { id: number }[])[0].id;

  it('keeps one outlook per year and area, the life as a whole once, a hope from 0 to 10 or words, and goes down and up again', async () => {
    const userId = await one(`INSERT INTO users (username, email) VALUES ('outlooks', 'outlooks@example.com') RETURNING id`, []);
    const areaId = await one(`INSERT INTO life_areas (user_id, name) VALUES ($1, 'Work') RETURNING id`, [userId]);
    const outlook = (year: number, area: number | null, hope: number | null, intention: string | null) =>
      query('INSERT INTO life_year_outlooks (user_id, year, area_id, hope, intention) VALUES ($1, $2, $3, $4, $5)', [userId, year, area, hope, intention]);
    await outlook(2026, null, 7, null);
    await outlook(2026, areaId, null, 'Ask for the new team');
    await expect(outlook(2026, null, 5, null)).rejects.toThrow(/uq_life_year_outlooks/);
    await expect(outlook(2026, areaId, 5, null)).rejects.toThrow(/uq_life_year_outlooks/);
    await expect(outlook(2027, null, 11, null)).rejects.toThrow(/chk_life_year_outlooks_hope/);
    await expect(outlook(2101, null, 5, null)).rejects.toThrow(/chk_life_year_outlooks_year/);
    await expect(outlook(2027, null, null, '  ')).rejects.toThrow(/chk_life_year_outlooks_intention/);
    await expect(outlook(2027, null, null, null)).rejects.toThrow(/chk_life_year_outlooks_content/);

    // An area's outlook goes with it, and the rest with the writer
    await query('DELETE FROM life_areas WHERE id = $1', [areaId]);
    expect(await query('SELECT year, area_id AS "areaId", hope FROM life_year_outlooks')).toEqual([{ year: 2026, areaId: null, hope: 7 }]);

    const runner = database.dataSource.createQueryRunner();
    try {
      await new LifeErpYearOutlooks1793577600000().down(runner);
      expect(await runner.hasTable('life_year_outlooks')).toBe(false);
      await new LifeErpYearOutlooks1793577600000().up(runner);
      expect(await runner.hasTable('life_year_outlooks')).toBe(true);
    } finally {
      await runner.release();
    }
  });
});
