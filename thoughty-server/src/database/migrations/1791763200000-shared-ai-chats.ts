import type { MigrationInterface, QueryRunner } from 'typeorm';

const ACTIONS = `'dismiss', 'request_private', 'hide_entry', 'remove_entry', 'suspend', 'ban', 'auto_hide', 'lift'`;

/**
 * Sharing an entry's AI chat under the entry: a snapshot of its messages taken when the writer shared it (one per
 * entry, gone with the entry or the account), and the likes and comments readers leave on it, which go with the
 * snapshot when the writer unshares it. Who may read it is never stored: it is the entry's audience, checked when
 * it is read.
 *
 * A report now says what it is about, the entry or the AI chat shared under it, one of each per reader and entry;
 * and an admin may remove a reported chat (`remove_ai_chat`).
 */
export class SharedAiChats1791763200000 implements MigrationInterface {
  name = 'SharedAiChats1791763200000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE shared_ai_chats (
        id SERIAL PRIMARY KEY,
        entry_id INTEGER NOT NULL REFERENCES entries(id) ON DELETE CASCADE,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        messages JSONB NOT NULL,
        shared_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT uq_shared_ai_chats_entry UNIQUE (entry_id)
      );
      CREATE INDEX idx_shared_ai_chats_user ON shared_ai_chats(user_id);

      CREATE TABLE shared_ai_chat_likes (
        shared_chat_id INTEGER NOT NULL REFERENCES shared_ai_chats(id) ON DELETE CASCADE,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (shared_chat_id, user_id)
      );
      CREATE INDEX idx_shared_ai_chat_likes_user ON shared_ai_chat_likes(user_id);

      CREATE TABLE shared_ai_chat_comments (
        id SERIAL PRIMARY KEY,
        shared_chat_id INTEGER NOT NULL REFERENCES shared_ai_chats(id) ON DELETE CASCADE,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        content VARCHAR(1000) NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
      CREATE INDEX idx_shared_ai_chat_comments_chat ON shared_ai_chat_comments(shared_chat_id, created_at);
      CREATE INDEX idx_shared_ai_chat_comments_user ON shared_ai_chat_comments(user_id);

      ALTER TABLE entry_reports
        ADD COLUMN subject VARCHAR(8) NOT NULL DEFAULT 'entry'
          CONSTRAINT chk_entry_reports_subject CHECK (subject IN ('entry', 'ai_chat')),
        DROP CONSTRAINT uq_entry_reports_entry_reporter,
        ADD CONSTRAINT uq_entry_reports_entry_reporter_subject UNIQUE (entry_id, reporter_id, subject);

      ALTER TABLE moderation_actions
        DROP CONSTRAINT chk_moderation_actions_action,
        ADD CONSTRAINT chk_moderation_actions_action CHECK (action IN (${ACTIONS}, 'remove_ai_chat'));
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DELETE FROM moderation_actions WHERE action = 'remove_ai_chat';
      ALTER TABLE moderation_actions
        DROP CONSTRAINT chk_moderation_actions_action,
        ADD CONSTRAINT chk_moderation_actions_action CHECK (action IN (${ACTIONS}));

      DELETE FROM entry_reports WHERE subject = 'ai_chat';
      ALTER TABLE entry_reports
        DROP CONSTRAINT uq_entry_reports_entry_reporter_subject,
        ADD CONSTRAINT uq_entry_reports_entry_reporter UNIQUE (entry_id, reporter_id),
        DROP COLUMN subject;

      DROP TABLE IF EXISTS shared_ai_chat_comments;
      DROP TABLE IF EXISTS shared_ai_chat_likes;
      DROP TABLE IF EXISTS shared_ai_chats;
    `);
  }
}
