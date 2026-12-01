import type { MigrationInterface, QueryRunner } from 'typeorm';

const AI_ACTIONS = `'ai_model_set', 'ai_model_clear', 'ai_disable', 'ai_enable'`;
const SETTING_ACTIONS = `'banner_publish', 'banner_unpublish', 'maintenance_on', 'maintenance_off', 'limit_set', 'limit_reset'`;

/**
 * The Admin area's app-wide settings beyond AI: the announcement, read-only maintenance and the limits, kept in
 * `app_settings` like each AI task's model (`announcement`, `maintenance`, `limit.<key>`), so they need no table of
 * their own. The audit log records each change of one (`banner_publish`, `banner_unpublish`, `maintenance_on`,
 * `maintenance_off`, `limit_set`, `limit_reset`) with the setting's key, its value before and after, and the admin's
 * optional note; an AI access change still needs a note, a model change still has none.
 */
export class AppWideSettings1792022400000 implements MigrationInterface {
  name = 'AppWideSettings1792022400000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE admin_actions
        ADD COLUMN setting VARCHAR(100) NULL,
        ADD COLUMN previous_value TEXT NULL,
        ADD COLUMN value TEXT NULL,
        DROP CONSTRAINT chk_admin_actions_action,
        DROP CONSTRAINT chk_admin_actions_note,
        ADD CONSTRAINT chk_admin_actions_action CHECK (action IN (${AI_ACTIONS}, ${SETTING_ACTIONS})),
        ADD CONSTRAINT chk_admin_actions_note CHECK (
          CASE
            WHEN action IN ('ai_disable', 'ai_enable') THEN note IS NOT NULL
            WHEN action IN ('ai_model_set', 'ai_model_clear') THEN note IS NULL
            ELSE true
          END
        ),
        ADD CONSTRAINT chk_admin_actions_setting CHECK ((action IN (${SETTING_ACTIONS})) = (setting IS NOT NULL));
    `);
  }

  /**
   * Rolling back forgets the new settings (no announcement, maintenance off, every limit at its default) and their
   * rows in the log.
   */
  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DELETE FROM app_settings WHERE key IN ('announcement', 'maintenance') OR key LIKE 'limit.%';
      DELETE FROM admin_actions WHERE action IN (${SETTING_ACTIONS});
      ALTER TABLE admin_actions
        DROP CONSTRAINT chk_admin_actions_setting,
        DROP CONSTRAINT chk_admin_actions_note,
        DROP CONSTRAINT chk_admin_actions_action,
        DROP COLUMN value,
        DROP COLUMN previous_value,
        DROP COLUMN setting,
        ADD CONSTRAINT chk_admin_actions_action CHECK (action IN (${AI_ACTIONS})),
        ADD CONSTRAINT chk_admin_actions_note CHECK ((action IN ('ai_disable', 'ai_enable')) = (note IS NOT NULL));
    `);
  }
}
