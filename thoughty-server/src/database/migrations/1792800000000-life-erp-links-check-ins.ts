import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Life ERP slice 7 (ADR 0029 › Links and check-ins):
 * - **`life_areas.diary_id`** and **`life_areas.tags`**: the diary and the tags whose entries an area shows next to its
 *   metrics (deleting the diary lets the link go);
 * - **`life_metrics.check_in`**: whether the periodic check-in asks for the metric (on unless the writer turns it off);
 * - **`life_entry_links`**: a journal entry written about one period of a metric (a note on a value), going with either
 *   side;
 * - **`life_check_in_reminders`**: the check-in reminder, one row per writer, shaped like the opt-in emails' settings,
 *   with `push` for a notification on the writer's devices beside (or instead of) the email.
 */
export class LifeErpLinksCheckIns1792800000000 implements MigrationInterface {
  name = 'LifeErpLinksCheckIns1792800000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE life_areas
        ADD COLUMN diary_id INTEGER NULL REFERENCES diaries(id) ON DELETE SET NULL,
        ADD COLUMN tags TEXT[] NOT NULL DEFAULT '{}';

      ALTER TABLE life_metrics ADD COLUMN check_in BOOLEAN NOT NULL DEFAULT TRUE;

      CREATE TABLE life_entry_links (
        id SERIAL PRIMARY KEY,
        entry_id INTEGER NOT NULL REFERENCES entries(id) ON DELETE CASCADE,
        metric_id INTEGER NOT NULL REFERENCES life_metrics(id) ON DELETE CASCADE,
        period_start DATE NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT uq_life_entry_links_metric_period_entry UNIQUE (metric_id, period_start, entry_id)
      );
      CREATE INDEX idx_life_entry_links_entry ON life_entry_links(entry_id);

      CREATE TABLE life_check_in_reminders (
        user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
        enabled BOOLEAN NOT NULL DEFAULT FALSE,
        push BOOLEAN NOT NULL DEFAULT FALSE,
        delivery_hour SMALLINT NOT NULL,
        time_zone VARCHAR(64) NOT NULL,
        diary_id INTEGER REFERENCES diaries(id) ON DELETE SET NULL,
        next_send_at TIMESTAMPTZ NOT NULL,
        last_sent_on DATE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT chk_life_check_in_reminders_hour CHECK (delivery_hour BETWEEN 0 AND 23)
      );
      CREATE INDEX idx_life_check_in_reminders_due ON life_check_in_reminders(next_send_at) WHERE enabled OR push;
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP TABLE IF EXISTS life_check_in_reminders;
      DROP TABLE IF EXISTS life_entry_links;
      ALTER TABLE life_metrics DROP COLUMN IF EXISTS check_in;
      ALTER TABLE life_areas DROP COLUMN IF EXISTS tags, DROP COLUMN IF EXISTS diary_id;
    `);
  }
}
