import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Message requests. A writer turns `users.message_requests_enabled` on (off for every account) to accept a first
 * message from writers they do not follow each other with. Such a one-to-one conversation names who sent it
 * (`conversations.requested_by_id`, one of its two writers) and waits as `pending` until the other writer accepts
 * (`accepted`, both may write) or declines it (`declined`, gone for them, still waiting for the sender). Once the
 * two follow each other, a pending or declined request becomes an ordinary conversation (both columns null).
 */
export class MessageRequests1791158400000 implements MigrationInterface {
  name = 'MessageRequests1791158400000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE users ADD COLUMN message_requests_enabled BOOLEAN NOT NULL DEFAULT false;
      ALTER TABLE conversations
        ADD COLUMN request_status VARCHAR(8),
        ADD COLUMN requested_by_id INTEGER,
        ADD CONSTRAINT chk_conversations_request CHECK (
          (request_status IS NULL AND requested_by_id IS NULL)
          OR (request_status IN ('pending', 'accepted', 'declined') AND NOT is_group
              AND requested_by_id IN (direct_low_id, direct_high_id))
        );
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DELETE FROM conversations WHERE request_status IN ('pending', 'declined');
      ALTER TABLE conversations
        DROP CONSTRAINT IF EXISTS chk_conversations_request,
        DROP COLUMN IF EXISTS requested_by_id,
        DROP COLUMN IF EXISTS request_status;
      ALTER TABLE users DROP COLUMN IF EXISTS message_requests_enabled;
    `);
  }
}
