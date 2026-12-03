import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Life ERP slice 4 (ADR 0029):
 * - **Scale presets** (`life_scales`): a writer's own rating scales, with one word per value, shared by the metrics that
 *   point to them (`life_metrics.scale_id`). Deleting a preset leaves its metrics with a copy of its words (the API
 *   copies them first; `SET NULL` is the backstop).
 * - **Start and end dates** on areas and metrics (`starts_on`, `ends_on`), typed or taken from a life era (`era_id`,
 *   whose dates the life era service keeps them in step with; deleting the era keeps the last dates).
 * - **Succession** (`life_metrics.replaces_metric_id`): a metric redefined as a new one points to the one it succeeds,
 *   which keeps its values and definition; a metric has one successor at most. Names stay unique among an area's
 *   tracked metrics only, so a successor can take the name of the archived metric it succeeds.
 */
export class LifeErpScalesDatesSuccession1792627200000 implements MigrationInterface {
  name = 'LifeErpScalesDatesSuccession1792627200000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE life_scales (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        name VARCHAR(50) NOT NULL,
        min_value INTEGER NOT NULL,
        max_value INTEGER NOT NULL,
        labels JSONB NOT NULL DEFAULT '[]'::jsonb,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT chk_life_scales_range CHECK (min_value < max_value AND max_value - min_value <= 100)
      );
      CREATE UNIQUE INDEX uq_life_scales_user_name ON life_scales(user_id, LOWER(name));

      ALTER TABLE life_areas
        ADD COLUMN starts_on DATE NULL,
        ADD COLUMN ends_on DATE NULL,
        ADD COLUMN era_id INTEGER NULL REFERENCES life_eras(id) ON DELETE SET NULL,
        ADD CONSTRAINT chk_life_areas_dates CHECK (starts_on IS NULL OR ends_on IS NULL OR starts_on <= ends_on);
      CREATE INDEX idx_life_areas_era ON life_areas(era_id) WHERE era_id IS NOT NULL;

      ALTER TABLE life_metrics
        ADD COLUMN scale_id INTEGER NULL REFERENCES life_scales(id) ON DELETE SET NULL,
        ADD COLUMN starts_on DATE NULL,
        ADD COLUMN ends_on DATE NULL,
        ADD COLUMN era_id INTEGER NULL REFERENCES life_eras(id) ON DELETE SET NULL,
        ADD COLUMN replaces_metric_id INTEGER NULL REFERENCES life_metrics(id) ON DELETE SET NULL,
        ADD CONSTRAINT chk_life_metrics_dates CHECK (starts_on IS NULL OR ends_on IS NULL OR starts_on <= ends_on),
        ADD CONSTRAINT chk_life_metrics_replaces CHECK (replaces_metric_id <> id),
        ADD CONSTRAINT uq_life_metrics_replaces UNIQUE (replaces_metric_id);
      CREATE INDEX idx_life_metrics_scale ON life_metrics(scale_id) WHERE scale_id IS NOT NULL;
      CREATE INDEX idx_life_metrics_era ON life_metrics(era_id) WHERE era_id IS NOT NULL;

      DROP INDEX uq_life_metrics_area_name;
      CREATE UNIQUE INDEX uq_life_metrics_area_name ON life_metrics(area_id, LOWER(name)) WHERE archived_at IS NULL;
    `);
  }

  /**
   * Presets, dates and successions have no column to go back to: metrics take a copy of their preset's words, and an
   * archived metric sharing a tracked one's name is renamed with its id, so names are unique again.
   */
  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      UPDATE life_metrics m SET labels = s.labels FROM life_scales s WHERE s.id = m.scale_id;
      UPDATE life_metrics m SET name = LEFT(m.name, 70) || ' (' || m.id || ')'
       WHERE m.archived_at IS NOT NULL
         AND EXISTS (SELECT 1 FROM life_metrics o WHERE o.area_id = m.area_id AND o.id <> m.id AND LOWER(o.name) = LOWER(m.name));
      DROP INDEX uq_life_metrics_area_name;
      CREATE UNIQUE INDEX uq_life_metrics_area_name ON life_metrics(area_id, LOWER(name));
      ALTER TABLE life_metrics
        DROP COLUMN replaces_metric_id,
        DROP COLUMN era_id,
        DROP COLUMN ends_on,
        DROP COLUMN starts_on,
        DROP COLUMN scale_id;
      ALTER TABLE life_areas
        DROP COLUMN era_id,
        DROP COLUMN ends_on,
        DROP COLUMN starts_on;
      DROP TABLE life_scales;
    `);
  }
}
