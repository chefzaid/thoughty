import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Life ERP slice 3 (ADR 0029 › Values): a value is now a number, a choice or a text. A choice metric's option is kept
 * by its key in `choice_value`, apart from `number_value`, so sums and averages over numbers never take in a choice's
 * key; a text metric's words go in `text_value`. A row still holds exactly one value, or says the period does not
 * apply. Metrics need no change: their type and frequency checks already list every type and frequency.
 */
export class LifeErpValueTypes1792540800000 implements MigrationInterface {
  name = 'LifeErpValueTypes1792540800000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE life_metric_values
        ADD COLUMN choice_value INTEGER NULL,
        ADD COLUMN text_value VARCHAR(500) NULL,
        DROP CONSTRAINT chk_life_metric_values_kind,
        ADD CONSTRAINT chk_life_metric_values_kind CHECK (
          CASE WHEN not_applicable THEN num_nonnulls(number_value, choice_value, text_value) = 0
               ELSE num_nonnulls(number_value, choice_value, text_value) = 1 END
        );
    `);
  }

  /** Choices and texts have no column to go back to: those values are deleted. */
  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DELETE FROM life_metric_values WHERE choice_value IS NOT NULL OR text_value IS NOT NULL;
      ALTER TABLE life_metric_values
        DROP CONSTRAINT chk_life_metric_values_kind,
        DROP COLUMN text_value,
        DROP COLUMN choice_value,
        ADD CONSTRAINT chk_life_metric_values_kind CHECK (not_applicable = (number_value IS NULL));
    `);
  }
}
