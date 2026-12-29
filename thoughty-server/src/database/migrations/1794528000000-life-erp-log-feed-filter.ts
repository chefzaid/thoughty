import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Life ERP (ADR 0029 › Log-fed metrics): allows a `log` metric to filter its source log's items by one choice or
 * yes/no field value (`log_filter_field_id` + `log_filter_value`), so a single log such as Purchases can feed
 * category-specific yearly expense metrics (Clothes, Gifts, Electronics…).
 */
export class LifeErpLogFeedFilter1794528000000 implements MigrationInterface {
  name = 'LifeErpLogFeedFilter1794528000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE life_metrics
        ADD COLUMN log_filter_field_id INTEGER NULL REFERENCES life_log_fields(id) ON DELETE RESTRICT,
        ADD COLUMN log_filter_value INTEGER NULL,
        ADD CONSTRAINT chk_life_metrics_log_filter
          CHECK ((log_filter_field_id IS NULL) = (log_filter_value IS NULL) AND (log_filter_field_id IS NULL OR type = 'log'));
      CREATE INDEX idx_life_metrics_log_filter_field ON life_metrics(log_filter_field_id) WHERE log_filter_field_id IS NOT NULL;
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP INDEX IF EXISTS idx_life_metrics_log_filter_field;
      ALTER TABLE life_metrics
        DROP CONSTRAINT IF EXISTS chk_life_metrics_log_filter,
        DROP COLUMN IF EXISTS log_filter_value,
        DROP COLUMN IF EXISTS log_filter_field_id;
    `);
  }
}
