import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Life ERP slice 9 (ADR 0031, calculated metrics):
 * - **`life_metrics.formula`**: a `formula` metric's formula, with its references by id (`{12} / {7} * 100`), and none
 *   for the other types (`chk_life_metrics_formula`);
 * - **`life_metric_inputs`**: which metrics each formula reads, so a loop is refused when a formula is saved and a metric
 *   a formula reads cannot be deleted or change its type or frequency. Both sides go with their metric.
 */
export class LifeErpFormulas1793059200000 implements MigrationInterface {
  name = 'LifeErpFormulas1793059200000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE life_metrics
        ADD COLUMN formula VARCHAR(1000) NULL,
        ADD CONSTRAINT chk_life_metrics_formula CHECK ((type = 'formula') = (formula IS NOT NULL));

      CREATE TABLE life_metric_inputs (
        metric_id INTEGER NOT NULL REFERENCES life_metrics(id) ON DELETE CASCADE,
        input_metric_id INTEGER NOT NULL REFERENCES life_metrics(id) ON DELETE CASCADE,
        CONSTRAINT pk_life_metric_inputs PRIMARY KEY (metric_id, input_metric_id),
        CONSTRAINT chk_life_metric_inputs_other CHECK (metric_id <> input_metric_id)
      );
      CREATE INDEX idx_life_metric_inputs_input ON life_metric_inputs(input_metric_id);
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP TABLE IF EXISTS life_metric_inputs;
      DELETE FROM life_metrics WHERE type = 'formula';
      ALTER TABLE life_metrics
        DROP CONSTRAINT IF EXISTS chk_life_metrics_formula,
        DROP COLUMN IF EXISTS formula;
    `);
  }
}
