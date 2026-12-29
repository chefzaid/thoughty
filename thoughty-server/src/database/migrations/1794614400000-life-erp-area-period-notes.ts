import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Life ERP (ADR 0029 › Links and check-ins): allows `life_entry_links` to attach a journal entry directly to a period
 * of an area (`area_id`, `frequency`, `period_start`) without tying it to one specific metric. Each row still targets
 * exactly one of: a metric's period, a log item, or an area's period.
 */
export class LifeErpAreaPeriodNotes1794614400000 implements MigrationInterface {
  name = 'LifeErpAreaPeriodNotes1794614400000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE life_entry_links
        ADD COLUMN area_id INTEGER NULL REFERENCES life_areas(id) ON DELETE CASCADE,
        ADD COLUMN frequency VARCHAR(10) NULL,
        DROP CONSTRAINT chk_life_entry_links_target,
        ADD CONSTRAINT chk_life_entry_links_target CHECK (
          (metric_id IS NOT NULL AND period_start IS NOT NULL AND log_item_id IS NULL AND area_id IS NULL AND frequency IS NULL)
          OR (metric_id IS NULL AND period_start IS NULL AND log_item_id IS NOT NULL AND area_id IS NULL AND frequency IS NULL)
          OR (metric_id IS NULL AND log_item_id IS NULL AND area_id IS NOT NULL AND period_start IS NOT NULL
              AND frequency IN ('day', 'week', 'month', 'quarter', 'year')));
      CREATE UNIQUE INDEX uq_life_entry_links_area_period_entry
        ON life_entry_links(area_id, frequency, period_start, entry_id) WHERE area_id IS NOT NULL;
      CREATE INDEX idx_life_entry_links_area ON life_entry_links(area_id) WHERE area_id IS NOT NULL;
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DELETE FROM life_entry_links WHERE area_id IS NOT NULL;
      DROP INDEX IF EXISTS idx_life_entry_links_area;
      DROP INDEX IF EXISTS uq_life_entry_links_area_period_entry;
      ALTER TABLE life_entry_links
        DROP CONSTRAINT IF EXISTS chk_life_entry_links_target,
        DROP COLUMN IF EXISTS frequency,
        DROP COLUMN IF EXISTS area_id,
        ADD CONSTRAINT chk_life_entry_links_target CHECK (
          (metric_id IS NOT NULL AND period_start IS NOT NULL AND log_item_id IS NULL)
          OR (metric_id IS NULL AND period_start IS NULL AND log_item_id IS NOT NULL));
    `);
  }
}
