import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Life ERP (ADR 0029 › Metric types): a rating's step (**`life_metrics.step`**), the gap between two values of its
 * scale, such as 0.5 for 1 to 10 by halves; null for whole steps. Only a rating has one, and it is above zero.
 */
export class LifeErpRatingSteps1794096000000 implements MigrationInterface {
  name = 'LifeErpRatingSteps1794096000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE life_metrics
        ADD COLUMN step NUMERIC(10, 4) NULL,
        ADD CONSTRAINT chk_life_metrics_step CHECK (step IS NULL OR (type = 'rating' AND step > 0));
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE life_metrics
        DROP CONSTRAINT IF EXISTS chk_life_metrics_step,
        DROP COLUMN IF EXISTS step;
    `);
  }
}
