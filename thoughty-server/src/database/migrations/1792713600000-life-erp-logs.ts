import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Life ERP slice 6 (ADR 0029 › Logs): the writer's logs of events and items, kept in an area (Trips, Books, Purchases).
 * - **`life_logs`**: a log of an area, its name unique in the area ignoring case;
 * - **`life_log_fields`**: the fields its items fill, each typed like a metric (the metric types, plus a day, an amount
 *   of money and a link; the check already lists the date ranges, places and people the epic plans);
 * - **`life_log_items`**: one event or thing, with a title, a status (wishlist, planned, in progress, done or
 *   abandoned) and an optional day it happened and day it ended;
 * - **`life_log_item_values`**: one row per item and field, in the typed columns of `life_metric_values` plus
 *   `date_value`, exactly one of them set. An item's field without a value has no row.
 * Everything goes with its area, and so with the account.
 */
export class LifeErpLogs1792713600000 implements MigrationInterface {
  name = 'LifeErpLogs1792713600000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE life_logs (
        id SERIAL PRIMARY KEY,
        area_id INTEGER NOT NULL REFERENCES life_areas(id) ON DELETE CASCADE,
        name VARCHAR(80) NOT NULL,
        icon VARCHAR(16) NULL,
        position INTEGER NOT NULL DEFAULT 0,
        archived_at TIMESTAMPTZ NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
      CREATE UNIQUE INDEX uq_life_logs_area_name ON life_logs(area_id, LOWER(name));

      CREATE TABLE life_log_fields (
        id SERIAL PRIMARY KEY,
        log_id INTEGER NOT NULL REFERENCES life_logs(id) ON DELETE CASCADE,
        name VARCHAR(80) NOT NULL,
        type VARCHAR(16) NOT NULL CONSTRAINT chk_life_log_fields_type
          CHECK (type IN ('rating', 'number', 'duration', 'boolean', 'choice', 'frequency', 'trend', 'text',
                          'date', 'date_range', 'location', 'money', 'link', 'people')),
        min_value NUMERIC(20, 6) NULL,
        max_value NUMERIC(20, 6) NULL,
        unit VARCHAR(20) NULL,
        labels JSONB NOT NULL DEFAULT '[]'::jsonb,
        position INTEGER NOT NULL DEFAULT 0,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT chk_life_log_fields_range CHECK (min_value IS NULL OR max_value IS NULL OR min_value <= max_value)
      );
      CREATE UNIQUE INDEX uq_life_log_fields_log_name ON life_log_fields(log_id, LOWER(name));

      CREATE TABLE life_log_items (
        id SERIAL PRIMARY KEY,
        log_id INTEGER NOT NULL REFERENCES life_logs(id) ON DELETE CASCADE,
        title VARCHAR(200) NOT NULL,
        status VARCHAR(16) NOT NULL DEFAULT 'done' CONSTRAINT chk_life_log_items_status
          CHECK (status IN ('wishlist', 'planned', 'in_progress', 'done', 'abandoned')),
        occurred_on DATE NULL,
        ended_on DATE NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT chk_life_log_items_dates CHECK (ended_on IS NULL OR (occurred_on IS NOT NULL AND occurred_on <= ended_on))
      );
      CREATE INDEX idx_life_log_items_log_occurred ON life_log_items(log_id, occurred_on);

      CREATE TABLE life_log_item_values (
        id SERIAL PRIMARY KEY,
        item_id INTEGER NOT NULL REFERENCES life_log_items(id) ON DELETE CASCADE,
        field_id INTEGER NOT NULL REFERENCES life_log_fields(id) ON DELETE CASCADE,
        number_value NUMERIC(20, 6) NULL,
        choice_value INTEGER NULL,
        text_value VARCHAR(500) NULL,
        date_value DATE NULL,
        CONSTRAINT uq_life_log_item_values_item_field UNIQUE (item_id, field_id),
        CONSTRAINT chk_life_log_item_values_kind CHECK (num_nonnulls(number_value, choice_value, text_value, date_value) = 1)
      );
      CREATE INDEX idx_life_log_item_values_field ON life_log_item_values(field_id);
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP TABLE life_log_item_values;
      DROP TABLE life_log_items;
      DROP TABLE life_log_fields;
      DROP TABLE life_logs;
    `);
  }
}
