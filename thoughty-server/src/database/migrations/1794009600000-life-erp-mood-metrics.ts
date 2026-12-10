import type { MigrationInterface, QueryRunner } from 'typeorm';

const TYPES_BEFORE = `'rating', 'number', 'duration', 'boolean', 'choice', 'frequency', 'trend', 'text', 'counter', 'formula', 'log'`;

/**
 * Life ERP (ADR 0029 › Metric types): the journal's mood as a metric (**`mood`**), a rating from 1 (very low) to 5
 * (very good) whose value in a period is the average of the moods of that period's entries, worked out as counters are.
 * Going down turns such metrics into ratings of the same scale, keeping the values typed in them.
 */
export class LifeErpMoodMetrics1794009600000 implements MigrationInterface {
  name = 'LifeErpMoodMetrics1794009600000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE life_metrics
        DROP CONSTRAINT chk_life_metrics_type,
        ADD CONSTRAINT chk_life_metrics_type CHECK (type IN (${TYPES_BEFORE}, 'mood'));
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      UPDATE life_metrics SET type = 'rating' WHERE type = 'mood';
      ALTER TABLE life_metrics
        DROP CONSTRAINT IF EXISTS chk_life_metrics_type,
        ADD CONSTRAINT chk_life_metrics_type CHECK (type IN (${TYPES_BEFORE}));
    `);
  }
}
