import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Life ERP slice 14b (ADR 0029 › The year's outlook and intentions): **`life_year_outlooks`**, what the writer hoped
 * for a year and meant to do with it, for one of their areas or for their life as a whole (`area_id` null): a **hope**
 * on the area scores' scale, from 0 to 10, and written **intentions**, compared at the year's end with the score the year
 * got. One per year and area (`uq_life_year_outlooks`, the whole life counting as one area); a row holds a hope or an
 * intention, never neither. It goes with the account and with its area.
 */
export class LifeErpYearOutlooks1793577600000 implements MigrationInterface {
  name = 'LifeErpYearOutlooks1793577600000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE life_year_outlooks (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        year SMALLINT NOT NULL CONSTRAINT chk_life_year_outlooks_year CHECK (year BETWEEN 1900 AND 2100),
        area_id INTEGER NULL REFERENCES life_areas(id) ON DELETE CASCADE,
        hope SMALLINT NULL CONSTRAINT chk_life_year_outlooks_hope CHECK (hope BETWEEN 0 AND 10),
        intention VARCHAR(2000) NULL CONSTRAINT chk_life_year_outlooks_intention CHECK (btrim(intention) <> ''),
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT chk_life_year_outlooks_content CHECK (hope IS NOT NULL OR intention IS NOT NULL)
      );
      CREATE UNIQUE INDEX uq_life_year_outlooks ON life_year_outlooks(user_id, year, COALESCE(area_id, 0));
      CREATE INDEX idx_life_year_outlooks_area ON life_year_outlooks(area_id) WHERE area_id IS NOT NULL;
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE IF EXISTS life_year_outlooks;');
  }
}
