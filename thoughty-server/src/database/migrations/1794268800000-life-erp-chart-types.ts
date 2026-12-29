import type { MigrationInterface, QueryRunner } from 'typeorm';

const CHARTS_BEFORE = `'line', 'bar', 'heatmap'`;

/**
 * Life ERP (ADR 0029 › Area scores and dashboards): allows stacked bar (`stacked`, for scores widgets) and pie (`pie`,
 * for scores and metric widgets) chart modes on dashboard widgets. Going down resets stacked/pie widgets to `bar`
 * before restoring the previous check constraint.
 */
export class LifeErpChartTypes1794268800000 implements MigrationInterface {
  name = 'LifeErpChartTypes1794268800000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE life_dashboard_widgets
        DROP CONSTRAINT chk_life_dashboard_widgets_chart_kind,
        ADD CONSTRAINT chk_life_dashboard_widgets_chart_kind CHECK (chart IN (${CHARTS_BEFORE}, 'stacked', 'pie'));
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      UPDATE life_dashboard_widgets SET chart = 'bar' WHERE chart IN ('stacked', 'pie');
      ALTER TABLE life_dashboard_widgets
        DROP CONSTRAINT IF EXISTS chk_life_dashboard_widgets_chart_kind,
        ADD CONSTRAINT chk_life_dashboard_widgets_chart_kind CHECK (chart IN (${CHARTS_BEFORE}));
    `);
  }
}
