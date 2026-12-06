import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Life ERP slice 14b (ADR 0029 › Markers typed in a cell): a marker on one period's value of one metric, typed after
 * `|` in its cell (`3 | breakup`), where an area's life event would be too broad: **`life_metric_values.marker`**, the
 * marker's words trimmed (up to 100 characters), empty for a marker without words, null for none. Only a value, a
 * text or not applicable carries one: a period without data has no row.
 */
export class LifeErpValueMarkers1793664000000 implements MigrationInterface {
  name = 'LifeErpValueMarkers1793664000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE life_metric_values
        ADD COLUMN marker VARCHAR(100) NULL,
        ADD CONSTRAINT chk_life_metric_values_marker CHECK (marker IS NULL OR marker = btrim(marker));
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE life_metric_values
        DROP CONSTRAINT IF EXISTS chk_life_metric_values_marker,
        DROP COLUMN IF EXISTS marker;
    `);
  }
}
