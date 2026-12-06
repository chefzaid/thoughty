import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Life ERP slice 12 (ADR 0029 › Goals, targets and habits):
 * - **`life_metrics.target`**: the value each period aims for, read the way the metric's direction says (at least it for
 *   higher is better, at most it for lower), on a metric holding numbers other than yes or no (`chk_life_metrics_target`);
 * - **`life_metrics.habit`**: a yes or no metric tracked daily or weekly, checked off as a habit (`chk_life_metrics_habit`);
 * - **`life_metrics.planned_days`**: the days of the week (ISO, 1 for Monday to 7 for Sunday) the writer's typical week
 *   plans it on: a daily yes or no, or a number of days counted weekly or less often (`chk_life_metrics_planned_days`);
 * - **`life_goals`**: the writer's goals on a metric or a log, each an average, a total or a count compared with a target
 *   over this week, month, quarter or year, or between two days. A goal goes with its metric, log or field.
 */
export class LifeErpGoalsHabits1793232000000 implements MigrationInterface {
  name = 'LifeErpGoalsHabits1793232000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE life_metrics
        ADD COLUMN target NUMERIC(20,6) NULL,
        ADD CONSTRAINT chk_life_metrics_target
          CHECK (target IS NULL OR (type NOT IN ('boolean', 'choice', 'text') AND direction <> 'neutral')),
        ADD COLUMN habit BOOLEAN NOT NULL DEFAULT FALSE,
        ADD CONSTRAINT chk_life_metrics_habit CHECK (NOT habit OR (type = 'boolean' AND frequency IN ('day', 'week'))),
        ADD COLUMN planned_days SMALLINT[] NOT NULL DEFAULT '{}',
        ADD CONSTRAINT chk_life_metrics_planned_days CHECK (
          planned_days <@ ARRAY[1, 2, 3, 4, 5, 6, 7]::smallint[]
          AND (cardinality(planned_days) = 0
               OR (type = 'boolean' AND frequency = 'day')
               OR (type IN ('number', 'counter', 'log', 'formula') AND frequency <> 'day')));
      CREATE TABLE life_goals (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        name VARCHAR(80) NULL,
        metric_id INTEGER NULL REFERENCES life_metrics(id) ON DELETE CASCADE,
        log_id INTEGER NULL REFERENCES life_logs(id) ON DELETE CASCADE,
        log_field_id INTEGER NULL REFERENCES life_log_fields(id) ON DELETE CASCADE,
        measure VARCHAR(10) NOT NULL CONSTRAINT chk_life_goals_measure CHECK (measure IN ('average', 'total', 'count')),
        comparison VARCHAR(8) NOT NULL CONSTRAINT chk_life_goals_comparison CHECK (comparison IN ('at_least', 'at_most')),
        target NUMERIC(20,6) NOT NULL,
        span VARCHAR(8) NOT NULL CONSTRAINT chk_life_goals_span CHECK (span IN ('week', 'month', 'quarter', 'year', 'dates')),
        starts_on DATE NULL,
        ends_on DATE NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT chk_life_goals_subject CHECK ((metric_id IS NULL) <> (log_id IS NULL)),
        CONSTRAINT chk_life_goals_log_field CHECK (log_id IS NULL OR ((measure = 'count') = (log_field_id IS NULL))),
        CONSTRAINT chk_life_goals_metric_field CHECK (metric_id IS NULL OR log_field_id IS NULL),
        CONSTRAINT chk_life_goals_dates CHECK (
          (span = 'dates') = (starts_on IS NOT NULL AND ends_on IS NOT NULL) AND (starts_on IS NULL OR ends_on >= starts_on))
      );
      CREATE INDEX idx_life_goals_user ON life_goals(user_id, id);
      CREATE INDEX idx_life_goals_metric ON life_goals(metric_id) WHERE metric_id IS NOT NULL;
      CREATE INDEX idx_life_goals_log ON life_goals(log_id) WHERE log_id IS NOT NULL;
      CREATE INDEX idx_life_goals_log_field ON life_goals(log_field_id) WHERE log_field_id IS NOT NULL;
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP TABLE IF EXISTS life_goals;
      ALTER TABLE life_metrics
        DROP CONSTRAINT IF EXISTS chk_life_metrics_planned_days,
        DROP COLUMN IF EXISTS planned_days,
        DROP CONSTRAINT IF EXISTS chk_life_metrics_habit,
        DROP COLUMN IF EXISTS habit,
        DROP CONSTRAINT IF EXISTS chk_life_metrics_target,
        DROP COLUMN IF EXISTS target;
    `);
  }
}
