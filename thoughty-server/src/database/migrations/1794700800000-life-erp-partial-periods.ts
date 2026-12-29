import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Partial periods on Life metric values: records the share of a period covered when a metric started or ended partway
 * through a period (e.g. `0.5` for half a month). Full periods keep `coverage` NULL, and not-applicable periods cannot
 * carry partial coverage.
 */
export class LifeErpPartialPeriods1794700800000 implements MigrationInterface {
  name = 'LifeErpPartialPeriods1794700800000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE life_metric_values
        ADD COLUMN coverage NUMERIC(5, 4) NULL,
        ADD CONSTRAINT chk_life_metric_values_coverage
          CHECK (coverage IS NULL OR (coverage > 0 AND coverage < 1 AND NOT not_applicable));
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE life_metric_values
        DROP CONSTRAINT IF EXISTS chk_life_metric_values_coverage,
        DROP COLUMN IF EXISTS coverage;
    `);
  }
}
