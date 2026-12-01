import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Web push for the writing reminder: one row per device a writer turned "Writing reminder on this device" on
 * for, with its push service endpoint (unique: a browser has one, and the writer who last turned it on there
 * owns it), the keys that encrypt each reminder for that browser, and the device's browser and system names.
 * Rows go with the account.
 *
 * The account reminder is now due while its email is on or while the writer has a device, so the worker's scan
 * can no longer go through the partial index on enabled rows: a plain index on `next_send_at` replaces it. A row
 * with both off is still read by the scan and skipped, as it was not before; there is one per writer at most.
 */
export class PushSubscriptions1791676800000 implements MigrationInterface {
  name = 'PushSubscriptions1791676800000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE push_subscriptions (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        endpoint VARCHAR(2048) NOT NULL,
        p256dh VARCHAR(128) NOT NULL,
        auth VARCHAR(64) NOT NULL,
        browser VARCHAR(40),
        system VARCHAR(40),
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT uq_push_subscriptions_endpoint UNIQUE (endpoint)
      );
      CREATE INDEX idx_push_subscriptions_user ON push_subscriptions(user_id);

      DROP INDEX IF EXISTS idx_writing_reminder_emails_due;
      CREATE INDEX idx_writing_reminder_emails_next_send ON writing_reminder_emails(next_send_at);
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP INDEX IF EXISTS idx_writing_reminder_emails_next_send;
      CREATE INDEX IF NOT EXISTS idx_writing_reminder_emails_due ON writing_reminder_emails(next_send_at) WHERE enabled;
      DROP TABLE IF EXISTS push_subscriptions;
    `);
  }
}
