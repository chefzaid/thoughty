import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Each AI usage row records the task that made the call (`tag`, `chat`, … as in `AI_TASKS`), so Admin › AI usage and
 * a writer's usage dashboard can show usage per task. Rows written before stay null and show as "Not recorded".
 *
 * The moderation pre-check is recorded too: it runs on the deployment's key for no writer, so its rows have no
 * `user_id`, and only its rows may lack one. No new index: the period reports read through the `created_at` and
 * `(user_id, created_at)` indexes and group the period's rows by task.
 */
export class AiUsageTask1791590400000 implements MigrationInterface {
  name = 'AiUsageTask1791590400000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE ai_usage_events ADD COLUMN task VARCHAR(20) NULL;
      ALTER TABLE ai_usage_events ALTER COLUMN user_id DROP NOT NULL;
      ALTER TABLE ai_usage_events ADD CONSTRAINT chk_ai_usage_events_writer
        CHECK (user_id IS NOT NULL OR (task IS NOT NULL AND task = 'moderation'));
    `);
  }

  /** Rolling back forgets the pre-check's usage (its rows have no writer) and every row's task. */
  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE ai_usage_events DROP CONSTRAINT IF EXISTS chk_ai_usage_events_writer;
      DELETE FROM ai_usage_events WHERE user_id IS NULL;
      ALTER TABLE ai_usage_events ALTER COLUMN user_id SET NOT NULL;
      ALTER TABLE ai_usage_events DROP COLUMN IF EXISTS task;
    `);
  }
}
