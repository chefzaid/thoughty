import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Life ERP slice 14 (ADR 0029 › Life timeline, events and state spans):
 * - **`life_eras.area_id`** and **`life_eras.state`**: an era of the writer's life may belong to one of their areas and
 *   name the state it is (In a relationship, Employed, Injured), a **state span** that formulas measure with `share` and
 *   that the area's charts show as a band. Deleting the area keeps the era (`ON DELETE SET NULL`);
 * - **`life_events`**: journal entries the writer marks as life events, each with the area it belongs to (or none) and
 *   its impact, from -2 (very hard) to 2 (very good). The entry stays the event: its day, title, words and photos are the
 *   entry's, so the mark goes with the entry and with the writer.
 */
export class LifeErpTimelineEvents1793404800000 implements MigrationInterface {
  name = 'LifeErpTimelineEvents1793404800000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE life_eras
        ADD COLUMN area_id INTEGER NULL REFERENCES life_areas(id) ON DELETE SET NULL,
        ADD COLUMN state VARCHAR(50) NULL,
        ADD CONSTRAINT chk_life_eras_state CHECK (state IS NULL OR (btrim(state) <> '' AND state !~ '["\\[\\]{}]'));
      CREATE INDEX idx_life_eras_area ON life_eras(area_id) WHERE area_id IS NOT NULL;
      CREATE TABLE life_events (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        entry_id INTEGER NOT NULL REFERENCES entries(id) ON DELETE CASCADE,
        area_id INTEGER NULL REFERENCES life_areas(id) ON DELETE SET NULL,
        impact SMALLINT NOT NULL CONSTRAINT chk_life_events_impact CHECK (impact BETWEEN -2 AND 2),
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT uq_life_events_entry UNIQUE (entry_id)
      );
      CREATE INDEX idx_life_events_user ON life_events(user_id);
      CREATE INDEX idx_life_events_area ON life_events(area_id) WHERE area_id IS NOT NULL;
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP TABLE IF EXISTS life_events;
      DROP INDEX IF EXISTS idx_life_eras_area;
      ALTER TABLE life_eras
        DROP CONSTRAINT IF EXISTS chk_life_eras_state,
        DROP COLUMN IF EXISTS state,
        DROP COLUMN IF EXISTS area_id;
    `);
  }
}
