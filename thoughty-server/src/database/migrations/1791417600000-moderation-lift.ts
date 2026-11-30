import type { MigrationInterface, QueryRunner } from 'typeorm';

const ACTIONS = `'dismiss', 'request_private', 'hide_entry', 'remove_entry', 'suspend', 'ban', 'auto_hide'`;

/**
 * An admin lifting a writer's suspension or ban from the moderation page: a `lift` row in the audit log, which must
 * carry the admin's note (`note`, for admins alone) and which no other action carries.
 */
export class ModerationLift1791417600000 implements MigrationInterface {
  name = 'ModerationLift1791417600000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE moderation_actions
        DROP CONSTRAINT chk_moderation_actions_action,
        ADD CONSTRAINT chk_moderation_actions_action CHECK (action IN (${ACTIONS}, 'lift')),
        ADD COLUMN note VARCHAR(500) NULL,
        ADD CONSTRAINT chk_moderation_actions_note CHECK ((action = 'lift') = (note IS NOT NULL));
    `);
  }

  /** Rolling back forgets the lifts themselves (the restrictions they cleared stay cleared). */
  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DELETE FROM moderation_actions WHERE action = 'lift';
      ALTER TABLE moderation_actions
        DROP CONSTRAINT IF EXISTS chk_moderation_actions_note,
        DROP COLUMN IF EXISTS note,
        DROP CONSTRAINT chk_moderation_actions_action,
        ADD CONSTRAINT chk_moderation_actions_action CHECK (action IN (${ACTIONS}));
    `);
  }
}
