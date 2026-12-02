import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * A new entry starts with the default visibility of the diary it is written in (Manage Diaries), so the writer-wide
 * `defaultVisibility` stops being a setting: no page ever set it, and the stored values are removed. Rolling back
 * leaves them out, and a new entry starts private, as that setting's default was.
 */
export class RemoveDefaultVisibility1792281600000 implements MigrationInterface {
  name = 'RemoveDefaultVisibility1792281600000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DELETE FROM settings WHERE key = 'defaultVisibility'`);
  }

  async down(): Promise<void> {
    // The removed values are not kept anywhere: a new entry starts private, the old default.
  }
}
