import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Life ERP's foundation (ADR 0029): the writer's areas of life, the sub-areas that group metrics inside an area, the
 * metrics they define, and one row per period a metric has a value for.
 *
 * Every table goes with the account (`life_areas.user_id`) and with its parent: an area takes its sub-areas, metrics
 * and values with it; a deleted sub-area leaves its metrics in the area. Names are unique ignoring case: areas per
 * writer, sub-areas and metrics per area. A metric's type, frequency and direction are checked against every value the
 * epic plans for, so a later slice adds a kind of metric without changing the table. A value is typed: the number
 * (zero included) in `number_value`, or `not_applicable`, never both; a period without a row has no data.
 */
export class LifeErp1792454400000 implements MigrationInterface {
  name = 'LifeErp1792454400000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE life_areas (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        name VARCHAR(50) NOT NULL,
        icon VARCHAR(16) NULL,
        color VARCHAR(7) NULL,
        description VARCHAR(500) NULL,
        position INTEGER NOT NULL DEFAULT 0,
        archived_at TIMESTAMPTZ NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
      CREATE UNIQUE INDEX uq_life_areas_user_name ON life_areas(user_id, LOWER(name));

      CREATE TABLE life_sub_areas (
        id SERIAL PRIMARY KEY,
        area_id INTEGER NOT NULL REFERENCES life_areas(id) ON DELETE CASCADE,
        name VARCHAR(50) NOT NULL,
        position INTEGER NOT NULL DEFAULT 0,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
      CREATE UNIQUE INDEX uq_life_sub_areas_area_name ON life_sub_areas(area_id, LOWER(name));

      CREATE TABLE life_metrics (
        id SERIAL PRIMARY KEY,
        area_id INTEGER NOT NULL REFERENCES life_areas(id) ON DELETE CASCADE,
        sub_area_id INTEGER NULL REFERENCES life_sub_areas(id) ON DELETE SET NULL,
        name VARCHAR(80) NOT NULL,
        help_text VARCHAR(500) NULL,
        type VARCHAR(16) NOT NULL CONSTRAINT chk_life_metrics_type
          CHECK (type IN ('rating', 'number', 'duration', 'boolean', 'choice', 'frequency', 'trend', 'text', 'counter', 'formula')),
        frequency VARCHAR(10) NOT NULL CONSTRAINT chk_life_metrics_frequency
          CHECK (frequency IN ('day', 'week', 'month', 'quarter', 'year')),
        direction VARCHAR(10) NOT NULL DEFAULT 'higher' CONSTRAINT chk_life_metrics_direction
          CHECK (direction IN ('higher', 'lower', 'neutral')),
        min_value NUMERIC(20, 6) NULL,
        max_value NUMERIC(20, 6) NULL,
        unit VARCHAR(20) NULL,
        labels JSONB NOT NULL DEFAULT '[]'::jsonb,
        position INTEGER NOT NULL DEFAULT 0,
        archived_at TIMESTAMPTZ NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT chk_life_metrics_range CHECK (min_value IS NULL OR max_value IS NULL OR min_value <= max_value)
      );
      CREATE UNIQUE INDEX uq_life_metrics_area_name ON life_metrics(area_id, LOWER(name));
      CREATE INDEX idx_life_metrics_sub_area ON life_metrics(sub_area_id) WHERE sub_area_id IS NOT NULL;

      CREATE TABLE life_metric_values (
        id SERIAL PRIMARY KEY,
        metric_id INTEGER NOT NULL REFERENCES life_metrics(id) ON DELETE CASCADE,
        period_start DATE NOT NULL,
        number_value NUMERIC(20, 6) NULL,
        not_applicable BOOLEAN NOT NULL DEFAULT false,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT uq_life_metric_values_metric_period UNIQUE (metric_id, period_start),
        CONSTRAINT chk_life_metric_values_kind CHECK (not_applicable = (number_value IS NULL))
      );
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP TABLE IF EXISTS life_metric_values;
      DROP TABLE IF EXISTS life_metrics;
      DROP TABLE IF EXISTS life_sub_areas;
      DROP TABLE IF EXISTS life_areas;
    `);
  }
}
