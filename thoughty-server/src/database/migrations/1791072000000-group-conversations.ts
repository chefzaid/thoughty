import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Group conversations. A group (`is_group`) names no pair of writers: it has an optional name, and the member who
 * made it is marked on their membership (`conversation_members.is_creator`, one per group), the only one who may
 * add members or rename it. A member who leaves loses their row, and the creator's mark goes with it, while the
 * messages they wrote stay with the others.
 */
export class GroupConversations1791072000000 implements MigrationInterface {
  name = 'GroupConversations1791072000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE conversations
        ADD COLUMN is_group BOOLEAN NOT NULL DEFAULT false,
        ADD COLUMN name VARCHAR(80),
        ADD CONSTRAINT chk_conversations_kind CHECK (
          (is_group AND direct_low_id IS NULL AND direct_high_id IS NULL)
          OR (NOT is_group AND direct_low_id IS NOT NULL AND direct_high_id IS NOT NULL AND name IS NULL)
        );
      ALTER TABLE conversation_members ADD COLUMN is_creator BOOLEAN NOT NULL DEFAULT false;
      CREATE UNIQUE INDEX uq_conversation_members_creator ON conversation_members(conversation_id) WHERE is_creator;
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DELETE FROM conversations WHERE is_group;
      DROP INDEX IF EXISTS uq_conversation_members_creator;
      ALTER TABLE conversation_members DROP COLUMN IF EXISTS is_creator;
      ALTER TABLE conversations
        DROP CONSTRAINT IF EXISTS chk_conversations_kind,
        DROP COLUMN IF EXISTS name,
        DROP COLUMN IF EXISTS is_group;
    `);
  }
}
