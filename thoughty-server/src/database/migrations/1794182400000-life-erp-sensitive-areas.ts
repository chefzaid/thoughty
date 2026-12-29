import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Life ERP (ADR 0029 › Privacy): marks an area as sensitive (**`life_areas.sensitive`**, false by default). A
 * sensitive area is left off dashboards and the year in review, while its values continue to follow the privacy blur.
 */
export class LifeErpSensitiveAreas1794182400000 implements MigrationInterface {
  name = 'LifeErpSensitiveAreas1794182400000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE life_areas
        ADD COLUMN sensitive BOOLEAN NOT NULL DEFAULT FALSE;
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE life_areas
        DROP COLUMN IF EXISTS sensitive;
    `);
  }
}
