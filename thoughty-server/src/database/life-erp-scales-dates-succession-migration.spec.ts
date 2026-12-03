import type { QueryRunner } from 'typeorm';
import { LifeErpScalesDatesSuccession1792627200000 } from './migrations/1792627200000-life-erp-scales-dates-succession';
import {
  createPostgresTestDatabase,
  describePostgres,
  POSTGRES_SETUP_TIMEOUT_MS,
  type PostgresTestDatabase,
} from './postgres-test-database.test-helpers';

describe('LifeErpScalesDatesSuccession1792627200000', () => {
  const queryRunner = { query: jest.fn() } as unknown as QueryRunner;
  const sql = () => (queryRunner.query as jest.Mock).mock.calls[0][0] as string;

  beforeEach(() => jest.clearAllMocks());

  it('adds scale presets, dates on areas and metrics, succession, and names unique among tracked metrics', async () => {
    await new LifeErpScalesDatesSuccession1792627200000().up(queryRunner);

    expect(sql()).toContain('CREATE TABLE life_scales');
    expect(sql()).toContain('CREATE UNIQUE INDEX uq_life_scales_user_name ON life_scales(user_id, LOWER(name))');
    expect(sql()).toContain('ADD COLUMN scale_id INTEGER NULL REFERENCES life_scales(id) ON DELETE SET NULL');
    expect(sql()).toContain('ADD COLUMN era_id INTEGER NULL REFERENCES life_eras(id) ON DELETE SET NULL');
    expect(sql()).toContain('ADD CONSTRAINT uq_life_metrics_replaces UNIQUE (replaces_metric_id)');
    expect(sql()).toContain('ON life_metrics(area_id, LOWER(name)) WHERE archived_at IS NULL');
  });

  it('copies the presets’ words and renames clashing archived metrics before going down', async () => {
    await new LifeErpScalesDatesSuccession1792627200000().down(queryRunner);

    expect(sql().indexOf('UPDATE life_metrics m SET labels = s.labels')).toBeLessThan(sql().indexOf('DROP TABLE life_scales'));
    expect(sql().indexOf("|| ' (' || m.id || ')'")).toBeLessThan(sql().indexOf('CREATE UNIQUE INDEX uq_life_metrics_area_name ON life_metrics(area_id, LOWER(name));'));
  });
});

describePostgres('LifeErpScalesDatesSuccession1792627200000 on PostgreSQL', () => {
  let database: PostgresTestDatabase;

  beforeAll(async () => {
    database = await createPostgresTestDatabase();
  }, POSTGRES_SETUP_TIMEOUT_MS);
  afterAll(async () => { await database?.drop(); });

  const one = async (sql: string, parameters: unknown[]) => ((await database.dataSource.query(sql, parameters)) as { id: number }[])[0].id;

  it('lets an archived metric share a tracked one’s name, one successor each, and goes down and up again', async () => {
    const userId = await one(`INSERT INTO users (username, email) VALUES ('scales', 'scales@example.com') RETURNING id`, []);
    const areaId = await one(`INSERT INTO life_areas (user_id, name) VALUES ($1, 'Life') RETURNING id`, [userId]);
    const scaleId = await one(`INSERT INTO life_scales (user_id, name, min_value, max_value, labels) VALUES ($1, 'Quality', 1, 5, '[{"value":5,"label":"Excellent"}]') RETURNING id`, [userId]);
    const old = await one(`INSERT INTO life_metrics (area_id, name, type, frequency, archived_at) VALUES ($1, 'Happiness', 'rating', 'month', now()) RETURNING id`, [areaId]);
    const successor = await one(
      `INSERT INTO life_metrics (area_id, name, type, frequency, scale_id, replaces_metric_id) VALUES ($1, 'Happiness', 'rating', 'week', $2, $3) RETURNING id`,
      [areaId, scaleId, old],
    );
    await expect(database.dataSource.query(`INSERT INTO life_metrics (area_id, name, type, frequency) VALUES ($1, 'HAPPINESS', 'rating', 'month')`, [areaId]))
      .rejects.toThrow(/uq_life_metrics_area_name/);
    await expect(database.dataSource.query(`INSERT INTO life_metrics (area_id, name, type, frequency, replaces_metric_id, archived_at) VALUES ($1, 'Twin', 'rating', 'month', $2, now())`, [areaId, old]))
      .rejects.toThrow(/uq_life_metrics_replaces/);
    await expect(database.dataSource.query(`INSERT INTO life_scales (user_id, name, min_value, max_value) VALUES ($1, 'Flat', 3, 3)`, [userId]))
      .rejects.toThrow(/chk_life_scales_range/);

    const runner = database.dataSource.createQueryRunner();
    try {
      await new LifeErpScalesDatesSuccession1792627200000().down(runner);
      const rows = (await runner.query('SELECT id, name, labels FROM life_metrics ORDER BY id')) as { id: number; name: string; labels: unknown }[];
      expect(rows).toEqual([
        { id: old, name: `Happiness (${old})`, labels: [] },
        { id: successor, name: 'Happiness', labels: [{ value: 5, label: 'Excellent' }] },
      ]);
      expect(await runner.hasTable('life_scales')).toBe(false);
      await new LifeErpScalesDatesSuccession1792627200000().up(runner);
      expect(await runner.hasColumn('life_metrics', 'replaces_metric_id')).toBe(true);
    } finally {
      await runner.release();
    }
  });
});
