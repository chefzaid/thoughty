import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Life ERP slice 8 (ADR 0029 › Counters, item links and reflections):
 * - **`life_metrics.counter_tags`**, **`counter_person_ids`** and **`counter_groups`**: what a `counter` metric counts,
 *   the entries carrying one of the tags or mentioning one of the people or someone of the groups (a merge of people
 *   moves the ids, a deletion takes them out);
 * - **`life_entry_links.log_item_id`**: an entry written about a log item (a trip, a book) beside the notes on values,
 *   each link about exactly one of the two;
 * - **`life_check_in_reflections`**: the reflection entry written at the end of a check-in, kept with the writer's day.
 */
export class LifeErpCountersItemLinks1792886400000 implements MigrationInterface {
  name = 'LifeErpCountersItemLinks1792886400000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE life_metrics
        ADD COLUMN counter_tags TEXT[] NOT NULL DEFAULT '{}',
        ADD COLUMN counter_person_ids INTEGER[] NOT NULL DEFAULT '{}',
        ADD COLUMN counter_groups TEXT[] NOT NULL DEFAULT '{}';
      CREATE INDEX idx_life_metrics_counter_people ON life_metrics USING GIN (counter_person_ids)
        WHERE cardinality(counter_person_ids) > 0;

      ALTER TABLE life_entry_links
        ADD COLUMN log_item_id INTEGER NULL REFERENCES life_log_items(id) ON DELETE CASCADE,
        ALTER COLUMN metric_id DROP NOT NULL,
        ALTER COLUMN period_start DROP NOT NULL,
        ADD CONSTRAINT chk_life_entry_links_target CHECK (
          (metric_id IS NOT NULL AND period_start IS NOT NULL AND log_item_id IS NULL)
          OR (metric_id IS NULL AND period_start IS NULL AND log_item_id IS NOT NULL));
      CREATE UNIQUE INDEX uq_life_entry_links_item_entry ON life_entry_links(log_item_id, entry_id) WHERE log_item_id IS NOT NULL;

      CREATE TABLE life_check_in_reflections (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        entry_id INTEGER NOT NULL REFERENCES entries(id) ON DELETE CASCADE,
        day DATE NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT uq_life_check_in_reflections_entry UNIQUE (entry_id)
      );
      CREATE INDEX idx_life_check_in_reflections_user_day ON life_check_in_reflections(user_id, day);
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP TABLE IF EXISTS life_check_in_reflections;
      DELETE FROM life_entry_links WHERE log_item_id IS NOT NULL;
      DROP INDEX IF EXISTS uq_life_entry_links_item_entry;
      ALTER TABLE life_entry_links
        DROP CONSTRAINT IF EXISTS chk_life_entry_links_target,
        DROP COLUMN IF EXISTS log_item_id,
        ALTER COLUMN metric_id SET NOT NULL,
        ALTER COLUMN period_start SET NOT NULL;
      DROP INDEX IF EXISTS idx_life_metrics_counter_people;
      UPDATE life_metrics SET type = 'number' WHERE type = 'counter';
      ALTER TABLE life_metrics
        DROP COLUMN IF EXISTS counter_groups,
        DROP COLUMN IF EXISTS counter_person_ids,
        DROP COLUMN IF EXISTS counter_tags;
    `);
  }
}
