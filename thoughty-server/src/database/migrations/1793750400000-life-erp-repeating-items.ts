import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Life ERP (ADR 0029 › Logs, repeating items): a log item that comes back every week, month or year (a subscription, a
 * weekly session) until an optional last day. **`life_log_items.repeat_every`** (`week`, `month` or `year`, null for
 * none) needs the day it happened; **`repeat_until`** needs a repeat; **`repeated_on`** is the day of the last copy the
 * server added, so a copy the writer deletes is not added again.
 */
export class LifeErpRepeatingItems1793750400000 implements MigrationInterface {
  name = 'LifeErpRepeatingItems1793750400000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE life_log_items
        ADD COLUMN repeat_every VARCHAR(8) NULL,
        ADD COLUMN repeat_until DATE NULL,
        ADD COLUMN repeated_on DATE NULL,
        ADD CONSTRAINT chk_life_log_items_repeat CHECK (
          (repeat_every IS NULL OR (repeat_every IN ('week', 'month', 'year') AND occurred_on IS NOT NULL))
          AND (repeat_until IS NULL OR (repeat_every IS NOT NULL AND repeat_until >= occurred_on))
        );
      CREATE INDEX idx_life_log_items_repeating ON life_log_items (log_id) WHERE repeat_every IS NOT NULL;
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP INDEX IF EXISTS idx_life_log_items_repeating;
      ALTER TABLE life_log_items
        DROP CONSTRAINT IF EXISTS chk_life_log_items_repeat,
        DROP COLUMN IF EXISTS repeated_on,
        DROP COLUMN IF EXISTS repeat_until,
        DROP COLUMN IF EXISTS repeat_every;
    `);
  }
}
