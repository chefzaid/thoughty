import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Life ERP slice 10 (ADR 0029 › Roll-ups and log-fed metrics):
 * - **`life_metrics.rollup`**: how a daily or weekly metric's values roll up into each month and year (`average`, `sum`,
 *   `min`, `max`, `last` or `count`), or none (`chk_life_metrics_rollup`, `chk_life_metrics_rollup_frequency`);
 * - **`log` metrics** fed by a log of any of the writer's areas: `log_id`, and `log_field_id` for the number or amount
 *   field summed, or none to count the items (`chk_life_metrics_log`). A log or a field feeding a metric stays until the
 *   metric stops reading it (the API refuses first; the foreign keys check at the end of each statement, so erasing an
 *   account takes them together).
 */
export class LifeErpRollupsLogFeeds1793145600000 implements MigrationInterface {
  name = 'LifeErpRollupsLogFeeds1793145600000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE life_metrics
        DROP CONSTRAINT chk_life_metrics_type,
        ADD CONSTRAINT chk_life_metrics_type
          CHECK (type IN ('rating', 'number', 'duration', 'boolean', 'choice', 'frequency', 'trend', 'text', 'counter', 'formula', 'log')),
        ADD COLUMN rollup VARCHAR(10) NULL
          CONSTRAINT chk_life_metrics_rollup CHECK (rollup IN ('average', 'sum', 'min', 'max', 'last', 'count')),
        ADD CONSTRAINT chk_life_metrics_rollup_frequency CHECK (rollup IS NULL OR frequency IN ('day', 'week')),
        ADD COLUMN log_id INTEGER NULL REFERENCES life_logs(id),
        ADD COLUMN log_field_id INTEGER NULL REFERENCES life_log_fields(id),
        ADD CONSTRAINT chk_life_metrics_log CHECK ((type = 'log') = (log_id IS NOT NULL) AND (log_field_id IS NULL OR log_id IS NOT NULL));
      CREATE INDEX idx_life_metrics_log ON life_metrics(log_id) WHERE log_id IS NOT NULL;
      CREATE INDEX idx_life_metrics_log_field ON life_metrics(log_field_id) WHERE log_field_id IS NOT NULL;
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP INDEX IF EXISTS idx_life_metrics_log_field;
      DROP INDEX IF EXISTS idx_life_metrics_log;
      ALTER TABLE life_metrics DROP CONSTRAINT IF EXISTS chk_life_metrics_log;
      UPDATE life_metrics SET type = 'number' WHERE type = 'log';
      ALTER TABLE life_metrics
        DROP COLUMN IF EXISTS log_field_id,
        DROP COLUMN IF EXISTS log_id,
        DROP CONSTRAINT IF EXISTS chk_life_metrics_rollup_frequency,
        DROP COLUMN IF EXISTS rollup,
        DROP CONSTRAINT chk_life_metrics_type,
        ADD CONSTRAINT chk_life_metrics_type
          CHECK (type IN ('rating', 'number', 'duration', 'boolean', 'choice', 'frequency', 'trend', 'text', 'counter', 'formula'));
    `);
  }
}
