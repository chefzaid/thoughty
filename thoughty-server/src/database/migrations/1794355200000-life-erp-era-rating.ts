import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Life ERP (ADR 0029 › Life timeline, events and state spans): adds an optional 1–5 quality rating to `life_eras`,
 * letting writers rate relationships, living arrangements, jobs or any other era/state span directly beside its dates.
 */
export class LifeErpEraRating1794355200000 implements MigrationInterface {
  name = 'LifeErpEraRating1794355200000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE life_eras
        ADD COLUMN rating SMALLINT NULL,
        ADD CONSTRAINT chk_life_eras_rating CHECK (rating IS NULL OR rating BETWEEN 1 AND 5);
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE life_eras
        DROP CONSTRAINT IF EXISTS chk_life_eras_rating,
        DROP COLUMN IF EXISTS rating;
    `);
  }
}
