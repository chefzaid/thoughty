import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Life ERP (ADR 0029 › Logs, tags): a log item takes the journal's tags, one tag concept across entries and logs.
 * **`life_log_items.tags`**, cleaned and each once as an entry's are, empty by default; the tag manager counts them,
 * and renaming or deleting a tag there changes them with the entries.
 */
export class LifeErpItemTags1793836800000 implements MigrationInterface {
  name = 'LifeErpItemTags1793836800000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE life_log_items ADD COLUMN tags TEXT[] NOT NULL DEFAULT '{}';
      CREATE INDEX idx_life_log_items_tags ON life_log_items USING GIN (tags);
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP INDEX IF EXISTS idx_life_log_items_tags;
      ALTER TABLE life_log_items DROP COLUMN IF EXISTS tags;
    `);
  }
}
