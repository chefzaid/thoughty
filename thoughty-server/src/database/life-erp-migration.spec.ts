import type { QueryRunner } from 'typeorm';
import { LifeErp1792454400000 } from './migrations/1792454400000-life-erp';
import { LifeErpLogs1792713600000 } from './migrations/1792713600000-life-erp-logs';
import { LifeErpLinksCheckIns1792800000000 } from './migrations/1792800000000-life-erp-links-check-ins';
import { LifeErpFormulas1793059200000 } from './migrations/1793059200000-life-erp-formulas';
import { LifeErpRollupsLogFeeds1793145600000 } from './migrations/1793145600000-life-erp-rollups-log-feeds';
import { LifeErpGoalsHabits1793232000000 } from './migrations/1793232000000-life-erp-goals-habits';
import { LifeErpDashboardsScores1793318400000 } from './migrations/1793318400000-life-erp-dashboards-scores';
import { LifeErpTimelineEvents1793404800000 } from './migrations/1793404800000-life-erp-timeline-events';
import { LifeErpEventWidgets1793491200000 } from './migrations/1793491200000-life-erp-event-widgets';
import { LifeErpYearOutlooks1793577600000 } from './migrations/1793577600000-life-erp-year-outlooks';
import { LifeErpValueMarkers1793664000000 } from './migrations/1793664000000-life-erp-value-markers';
import { LifeErpRepeatingItems1793750400000 } from './migrations/1793750400000-life-erp-repeating-items';
import { LifeErpItemTags1793836800000 } from './migrations/1793836800000-life-erp-item-tags';
import { LifeErpTagWidgets1793923200000 } from './migrations/1793923200000-life-erp-tag-widgets';
import { LifeErpMoodMetrics1794009600000 } from './migrations/1794009600000-life-erp-mood-metrics';
import { LifeErpRatingSteps1794096000000 } from './migrations/1794096000000-life-erp-rating-steps';
import { LifeErpSensitiveAreas1794182400000 } from './migrations/1794182400000-life-erp-sensitive-areas';
import { LifeErpChartTypes1794268800000 } from './migrations/1794268800000-life-erp-chart-types';
import { LifeErpEraRating1794355200000 } from './migrations/1794355200000-life-erp-era-rating';
import { LifeErpCalendarChart1794441600000 } from './migrations/1794441600000-life-erp-calendar-chart';
import { LifeErpLogFeedFilter1794528000000 } from './migrations/1794528000000-life-erp-log-feed-filter';
import { LifeErpAreaPeriodNotes1794614400000 } from './migrations/1794614400000-life-erp-area-period-notes';
import { LifeErpPartialPeriods1794700800000 } from './migrations/1794700800000-life-erp-partial-periods';
import { LifeErpCountersItemLinks1792886400000 } from './migrations/1792886400000-life-erp-counters-item-links';
import {
  createPostgresTestDatabase,
  describePostgres,
  POSTGRES_SETUP_TIMEOUT_MS,
  type PostgresTestDatabase,
} from './postgres-test-database.test-helpers';

describe('LifeErp1792454400000', () => {
  const queryRunner = { query: jest.fn() } as unknown as QueryRunner;
  const sql = () => (queryRunner.query as jest.Mock).mock.calls[0][0] as string;

  beforeEach(() => jest.clearAllMocks());

  it('keeps areas per writer, gone with the account, with one name each whatever its case', async () => {
    await new LifeErp1792454400000().up(queryRunner);

    expect(queryRunner.query).toHaveBeenCalledTimes(1);
    expect(sql()).toContain('CREATE TABLE life_areas');
    expect(sql()).toContain('user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE');
    expect(sql()).toContain('CREATE UNIQUE INDEX uq_life_areas_user_name ON life_areas(user_id, LOWER(name))');
  });

  it('groups metrics in sub-areas, which leave their metrics in the area when deleted', async () => {
    await new LifeErp1792454400000().up(queryRunner);

    expect(sql()).toContain('area_id INTEGER NOT NULL REFERENCES life_areas(id) ON DELETE CASCADE');
    expect(sql()).toContain('sub_area_id INTEGER NULL REFERENCES life_sub_areas(id) ON DELETE SET NULL');
    expect(sql()).toContain('CREATE UNIQUE INDEX uq_life_sub_areas_area_name ON life_sub_areas(area_id, LOWER(name))');
    expect(sql()).toContain('CREATE UNIQUE INDEX uq_life_metrics_area_name ON life_metrics(area_id, LOWER(name))');
  });

  it('checks every metric type, frequency and direction the epic plans, and a range that is not upside down', async () => {
    await new LifeErp1792454400000().up(queryRunner);

    expect(sql()).toContain("CHECK (frequency IN ('day', 'week', 'month', 'quarter', 'year'))");
    expect(sql()).toContain("CHECK (direction IN ('higher', 'lower', 'neutral'))");
    expect(sql()).toMatch(/CHECK \(type IN \('rating', 'number', 'duration'/);
    expect(sql()).toContain('CHECK (min_value IS NULL OR max_value IS NULL OR min_value <= max_value)');
  });

  it('types each value, one per metric and period, a number or not applicable', async () => {
    await new LifeErp1792454400000().up(queryRunner);

    expect(sql()).toContain('metric_id INTEGER NOT NULL REFERENCES life_metrics(id) ON DELETE CASCADE');
    expect(sql()).toContain('number_value NUMERIC(20, 6) NULL');
    expect(sql()).toContain('CONSTRAINT uq_life_metric_values_metric_period UNIQUE (metric_id, period_start)');
    expect(sql()).toContain('CHECK (not_applicable = (number_value IS NULL))');
  });

  it('drops the tables, children first, on the way down', async () => {
    await new LifeErp1792454400000().down(queryRunner);

    const order = ['life_metric_values', 'life_metrics', 'life_sub_areas', 'life_areas'].map((table) => sql().indexOf(`DROP TABLE IF EXISTS ${table};`));
    expect(order.every((position) => position >= 0)).toBe(true);
    expect([...order].sort((left, right) => left - right)).toEqual(order);
  });
});

describePostgres('LifeErp1792454400000 on PostgreSQL', () => {
  let database: PostgresTestDatabase;

  beforeAll(async () => {
    database = await createPostgresTestDatabase();
  }, POSTGRES_SETUP_TIMEOUT_MS);
  afterAll(async () => { await database?.drop(); });

  const one = async (sql: string, parameters: unknown[]) => ((await database.dataSource.query(sql, parameters)) as { id: number }[])[0].id;

  it('refuses a value that is both a number and not applicable, or neither, and a second value for a period', async () => {
    const { dataSource } = database;
    const userId = await one(`INSERT INTO users (username, email) VALUES ('life', 'life@example.com') RETURNING id`, []);
    const areaId = await one(`INSERT INTO life_areas (user_id, name) VALUES ($1, 'Health') RETURNING id`, [userId]);
    await expect(dataSource.query(`INSERT INTO life_areas (user_id, name) VALUES ($1, 'HEALTH')`, [userId])).rejects.toThrow(/uq_life_areas_user_name/);
    const metricId = await one(
      `INSERT INTO life_metrics (area_id, name, type, frequency, min_value, max_value) VALUES ($1, 'Sleep', 'rating', 'month', 1, 5) RETURNING id`,
      [areaId],
    );
    await expect(dataSource.query(
      `INSERT INTO life_metrics (area_id, name, type, frequency) VALUES ($1, 'Mood', 'stars', 'month')`, [areaId],
    )).rejects.toThrow(/chk_life_metrics_type/);
    await expect(dataSource.query(
      `INSERT INTO life_metrics (area_id, name, type, frequency, min_value, max_value) VALUES ($1, 'Upside', 'number', 'year', 5, 1)`, [areaId],
    )).rejects.toThrow(/chk_life_metrics_range/);

    await dataSource.query(`INSERT INTO life_metric_values (metric_id, period_start, number_value) VALUES ($1, '2026-01-01', 0)`, [metricId]);
    await dataSource.query(`INSERT INTO life_metric_values (metric_id, period_start, not_applicable) VALUES ($1, '2026-02-01', TRUE)`, [metricId]);
    await expect(dataSource.query(
      `INSERT INTO life_metric_values (metric_id, period_start, number_value, not_applicable) VALUES ($1, '2026-03-01', 2, TRUE)`, [metricId],
    )).rejects.toThrow(/chk_life_metric_values_kind/);
    await expect(dataSource.query(`INSERT INTO life_metric_values (metric_id, period_start) VALUES ($1, '2026-04-01')`, [metricId]))
      .rejects.toThrow(/chk_life_metric_values_kind/);
    await expect(dataSource.query(`INSERT INTO life_metric_values (metric_id, period_start, number_value) VALUES ($1, '2026-01-01', 3)`, [metricId]))
      .rejects.toThrow(/uq_life_metric_values_metric_period/);

    await dataSource.query('DELETE FROM users WHERE id = $1', [userId]);
    const [{ count }] = await dataSource.query('SELECT COUNT(*)::int AS count FROM life_metric_values');
    expect(count).toBe(0);
  });

  it('goes down and up again', async () => {
    const runner = database.dataSource.createQueryRunner();
    try {
      // The logs (slice 6), the entry links (slice 7), the item links (slice 8) and the formulas' inputs (slice 9) the log-fed metrics (slice 10), the goals (slice 12), the dashboards (slice 13) and the eras' areas and the life events (slice 14) and the events widgets and year outlooks (slice 14b) hang from the areas: they go first and come back last
      await new LifeErpPartialPeriods1794700800000().down(runner);
      await new LifeErpAreaPeriodNotes1794614400000().down(runner);
      await new LifeErpLogFeedFilter1794528000000().down(runner);
      await new LifeErpCalendarChart1794441600000().down(runner);
      await new LifeErpEraRating1794355200000().down(runner);
      await new LifeErpChartTypes1794268800000().down(runner);
      await new LifeErpSensitiveAreas1794182400000().down(runner);
      await new LifeErpRatingSteps1794096000000().down(runner);
      await new LifeErpMoodMetrics1794009600000().down(runner);
      await new LifeErpTagWidgets1793923200000().down(runner);
      await new LifeErpItemTags1793836800000().down(runner);
      await new LifeErpRepeatingItems1793750400000().down(runner);
      await new LifeErpValueMarkers1793664000000().down(runner);
      await new LifeErpYearOutlooks1793577600000().down(runner);
      await new LifeErpEventWidgets1793491200000().down(runner);
      await new LifeErpTimelineEvents1793404800000().down(runner);
      await new LifeErpDashboardsScores1793318400000().down(runner);
      await new LifeErpGoalsHabits1793232000000().down(runner);
      await new LifeErpRollupsLogFeeds1793145600000().down(runner);
      await new LifeErpFormulas1793059200000().down(runner);
      await new LifeErpCountersItemLinks1792886400000().down(runner);
      await new LifeErpLinksCheckIns1792800000000().down(runner);
      await new LifeErpLogs1792713600000().down(runner);
      await new LifeErp1792454400000().down(runner);
      expect(await runner.hasTable('life_areas')).toBe(false);
      await new LifeErp1792454400000().up(runner);
      await new LifeErpLogs1792713600000().up(runner);
      await new LifeErpLinksCheckIns1792800000000().up(runner);
      await new LifeErpCountersItemLinks1792886400000().up(runner);
      await new LifeErpFormulas1793059200000().up(runner);
      await new LifeErpRollupsLogFeeds1793145600000().up(runner);
      await new LifeErpGoalsHabits1793232000000().up(runner);
      await new LifeErpDashboardsScores1793318400000().up(runner);
      await new LifeErpTimelineEvents1793404800000().up(runner);
      await new LifeErpEventWidgets1793491200000().up(runner);
      await new LifeErpYearOutlooks1793577600000().up(runner);
      await new LifeErpValueMarkers1793664000000().up(runner);
      await new LifeErpRepeatingItems1793750400000().up(runner);
      await new LifeErpItemTags1793836800000().up(runner);
      await new LifeErpTagWidgets1793923200000().up(runner);
      await new LifeErpMoodMetrics1794009600000().up(runner);
      await new LifeErpRatingSteps1794096000000().up(runner);
      await new LifeErpSensitiveAreas1794182400000().up(runner);
      await new LifeErpChartTypes1794268800000().up(runner);
      await new LifeErpEraRating1794355200000().up(runner);
      await new LifeErpCalendarChart1794441600000().up(runner);
      await new LifeErpLogFeedFilter1794528000000().up(runner);
      await new LifeErpAreaPeriodNotes1794614400000().up(runner);
      await new LifeErpPartialPeriods1794700800000().up(runner);
      expect(await runner.hasTable('life_metric_values')).toBe(true);
    } finally {
      await runner.release();
    }
  });
});
