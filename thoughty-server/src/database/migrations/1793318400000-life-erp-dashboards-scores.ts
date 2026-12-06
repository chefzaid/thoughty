import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Life ERP slice 13 (ADR 0029 › Area scores and dashboards):
 * - **`life_areas.score_weight`** and **`life_metrics.score_weight`**: how much an area counts in the life score and a
 *   metric in its area's score, from 0 (left out) to 10, 1 unless the writer says otherwise;
 * - **`life_dashboards`**: the writer's dashboards, in their order;
 * - **`life_dashboard_widgets`**: each dashboard's widgets, in their order: a metric's chart or latest value, the area
 *   and life scores, the wheel of life, a log's latest items, the goals, the habits, and the journal's activity and moods.
 *   A widget goes with its dashboard, and with the metric or log it shows.
 */
export class LifeErpDashboardsScores1793318400000 implements MigrationInterface {
  name = 'LifeErpDashboardsScores1793318400000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE life_areas
        ADD COLUMN score_weight SMALLINT NOT NULL DEFAULT 1,
        ADD CONSTRAINT chk_life_areas_score_weight CHECK (score_weight BETWEEN 0 AND 10);
      ALTER TABLE life_metrics
        ADD COLUMN score_weight SMALLINT NOT NULL DEFAULT 1,
        ADD CONSTRAINT chk_life_metrics_score_weight CHECK (score_weight BETWEEN 0 AND 10);
      CREATE TABLE life_dashboards (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        name VARCHAR(50) NOT NULL,
        position INTEGER NOT NULL DEFAULT 0,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
      CREATE INDEX idx_life_dashboards_user ON life_dashboards(user_id, position);
      CREATE TABLE life_dashboard_widgets (
        id SERIAL PRIMARY KEY,
        dashboard_id INTEGER NOT NULL REFERENCES life_dashboards(id) ON DELETE CASCADE,
        kind VARCHAR(10) NOT NULL CONSTRAINT chk_life_dashboard_widgets_kind
          CHECK (kind IN ('metric', 'latest', 'scores', 'wheel', 'log', 'goals', 'habits', 'activity', 'moods')),
        metric_id INTEGER NULL REFERENCES life_metrics(id) ON DELETE CASCADE,
        log_id INTEGER NULL REFERENCES life_logs(id) ON DELETE CASCADE,
        chart VARCHAR(8) NULL CONSTRAINT chk_life_dashboard_widgets_chart_kind CHECK (chart IN ('line', 'bar', 'heatmap')),
        span VARCHAR(8) NULL CONSTRAINT chk_life_dashboard_widgets_span_kind CHECK (span IN ('month', 'quarter', 'year')),
        position INTEGER NOT NULL DEFAULT 0,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT chk_life_dashboard_widgets_metric CHECK ((metric_id IS NOT NULL) = (kind IN ('metric', 'latest'))),
        CONSTRAINT chk_life_dashboard_widgets_log CHECK ((log_id IS NOT NULL) = (kind = 'log')),
        CONSTRAINT chk_life_dashboard_widgets_chart CHECK ((chart IS NOT NULL) = (kind IN ('metric', 'scores'))),
        CONSTRAINT chk_life_dashboard_widgets_span CHECK ((span IS NOT NULL) = (kind IN ('scores', 'wheel')))
      );
      CREATE INDEX idx_life_dashboard_widgets_dashboard ON life_dashboard_widgets(dashboard_id, position);
      CREATE INDEX idx_life_dashboard_widgets_metric ON life_dashboard_widgets(metric_id) WHERE metric_id IS NOT NULL;
      CREATE INDEX idx_life_dashboard_widgets_log ON life_dashboard_widgets(log_id) WHERE log_id IS NOT NULL;
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP TABLE IF EXISTS life_dashboard_widgets;
      DROP TABLE IF EXISTS life_dashboards;
      ALTER TABLE life_metrics
        DROP CONSTRAINT IF EXISTS chk_life_metrics_score_weight,
        DROP COLUMN IF EXISTS score_weight;
      ALTER TABLE life_areas
        DROP CONSTRAINT IF EXISTS chk_life_areas_score_weight,
        DROP COLUMN IF EXISTS score_weight;
    `);
  }
}
