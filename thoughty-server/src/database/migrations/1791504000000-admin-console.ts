import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * The Admin area's first pages: the deployment's settings admins change (`app_settings`, for now the AI model of each
 * task), the audit log of what admins did there (`admin_actions`: a model set or cleared, AI turned off or back on
 * for a writer), and an index so the usage report reads a period of `ai_usage_events` without scanning every row.
 */
export class AdminConsole1791504000000 implements MigrationInterface {
  name = 'AdminConsole1791504000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE app_settings (
        key VARCHAR(100) PRIMARY KEY,
        value TEXT NOT NULL,
        updated_by INTEGER NULL REFERENCES users(id) ON DELETE SET NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
      CREATE INDEX idx_app_settings_updated_by ON app_settings(updated_by);

      CREATE TABLE admin_actions (
        id SERIAL PRIMARY KEY,
        admin_id INTEGER NULL REFERENCES users(id) ON DELETE SET NULL,
        action VARCHAR(20) NOT NULL CONSTRAINT chk_admin_actions_action CHECK (action IN (
          'ai_model_set', 'ai_model_clear', 'ai_disable', 'ai_enable'
        )),
        task VARCHAR(20) NULL,
        previous_model VARCHAR(200) NULL,
        model VARCHAR(200) NULL,
        writer_id INTEGER NULL REFERENCES users(id) ON DELETE CASCADE,
        note VARCHAR(500) NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT chk_admin_actions_task CHECK ((action IN ('ai_model_set', 'ai_model_clear')) = (task IS NOT NULL)),
        CONSTRAINT chk_admin_actions_model CHECK ((action = 'ai_model_set') = (model IS NOT NULL)),
        CONSTRAINT chk_admin_actions_writer CHECK ((action IN ('ai_disable', 'ai_enable')) = (writer_id IS NOT NULL)),
        CONSTRAINT chk_admin_actions_note CHECK ((action IN ('ai_disable', 'ai_enable')) = (note IS NOT NULL))
      );
      CREATE INDEX idx_admin_actions_writer ON admin_actions(writer_id, created_at);
      CREATE INDEX idx_admin_actions_admin ON admin_actions(admin_id);

      CREATE INDEX idx_ai_usage_events_created_at ON ai_usage_events(created_at);
    `);
  }

  /**
   * Rolling back forgets the overrides (every task is back on its environment default) and the log. A writer whose AI
   * was turned off stays so: that is the `aiAccessDisabledAt` setting, which this migration does not create.
   */
  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP INDEX IF EXISTS idx_ai_usage_events_created_at;
      DROP TABLE IF EXISTS admin_actions;
      DROP TABLE IF EXISTS app_settings;
    `);
  }
}
