import type { MigrationInterface, QueryRunner } from 'typeorm';

const REASONS = `('violence', 'hate', 'harassment', 'self_harm', 'sexual', 'spam', 'other')`;

/**
 * Reporting shared entries and moderating them: who may run the admin pages (`users.is_admin`, set only by
 * `npm run admin:grant`), how long a writer may not share (`sharing_suspended_until`, `sharing_banned_at`), the
 * reports readers send with their AI pre-check, and the audit log of every moderation decision.
 */
export class EntryReports1791331200000 implements MigrationInterface {
  name = 'EntryReports1791331200000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE users
        ADD COLUMN is_admin BOOLEAN NOT NULL DEFAULT false,
        ADD COLUMN sharing_suspended_until TIMESTAMPTZ NULL,
        ADD COLUMN sharing_banned_at TIMESTAMPTZ NULL;

      CREATE TABLE entry_reports (
        id SERIAL PRIMARY KEY,
        entry_id INTEGER NOT NULL REFERENCES entries(id) ON DELETE CASCADE,
        reporter_id INTEGER NULL REFERENCES users(id) ON DELETE SET NULL,
        reason VARCHAR(20) NOT NULL CONSTRAINT chk_entry_reports_reason CHECK (reason IN ${REASONS}),
        note VARCHAR(500) NULL,
        status VARCHAR(12) NOT NULL DEFAULT 'open'
          CONSTRAINT chk_entry_reports_status CHECK (status IN ('open', 'dismissed', 'upheld')),
        ai_status VARCHAR(12) NOT NULL DEFAULT 'pending'
          CONSTRAINT chk_entry_reports_ai_status CHECK (ai_status IN ('pending', 'checked', 'not_checked')),
        ai_severity VARCHAR(8) NULL
          CONSTRAINT chk_entry_reports_ai_severity CHECK (ai_severity IN ('none', 'low', 'medium', 'high')),
        ai_rationale VARCHAR(300) NULL,
        ai_model VARCHAR(200) NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        resolved_at TIMESTAMPTZ NULL,
        CONSTRAINT uq_entry_reports_entry_reporter UNIQUE (entry_id, reporter_id),
        CONSTRAINT chk_entry_reports_ai_result CHECK ((ai_status = 'checked') = (ai_severity IS NOT NULL))
      );
      CREATE INDEX idx_entry_reports_open ON entry_reports(entry_id) WHERE status = 'open';
      CREATE INDEX idx_entry_reports_ai_pending ON entry_reports(id) WHERE ai_status = 'pending';
      CREATE INDEX idx_entry_reports_reporter ON entry_reports(reporter_id);

      CREATE TABLE moderation_actions (
        id SERIAL PRIMARY KEY,
        admin_id INTEGER NULL REFERENCES users(id) ON DELETE SET NULL,
        writer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        entry_id INTEGER NULL REFERENCES entries(id) ON DELETE SET NULL,
        action VARCHAR(20) NOT NULL CONSTRAINT chk_moderation_actions_action CHECK (action IN (
          'dismiss', 'request_private', 'hide_entry', 'remove_entry', 'suspend', 'ban', 'auto_hide'
        )),
        reason VARCHAR(20) NULL CONSTRAINT chk_moderation_actions_reason CHECK (reason IN ${REASONS}),
        deadline TIMESTAMPTZ NULL,
        until TIMESTAMPTZ NULL,
        settled_at TIMESTAMPTZ NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT chk_moderation_actions_deadline CHECK ((action = 'request_private') = (deadline IS NOT NULL)),
        CONSTRAINT chk_moderation_actions_until CHECK ((action = 'suspend') = (until IS NOT NULL))
      );
      CREATE INDEX idx_moderation_actions_writer ON moderation_actions(writer_id, created_at DESC);
      CREATE INDEX idx_moderation_actions_entry ON moderation_actions(entry_id);
      CREATE INDEX idx_moderation_actions_admin ON moderation_actions(admin_id);
      CREATE INDEX idx_moderation_actions_due ON moderation_actions(deadline)
        WHERE action = 'request_private' AND settled_at IS NULL;
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP TABLE IF EXISTS moderation_actions;
      DROP TABLE IF EXISTS entry_reports;
      ALTER TABLE users
        DROP COLUMN IF EXISTS sharing_banned_at,
        DROP COLUMN IF EXISTS sharing_suspended_until,
        DROP COLUMN IF EXISTS is_admin;
    `);
  }
}
