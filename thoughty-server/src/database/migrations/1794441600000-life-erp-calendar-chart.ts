import type { MigrationInterface, QueryRunner } from 'typeorm';

const CHARTS_BEFORE = `'line', 'bar', 'heatmap', 'stacked', 'pie'`;

/**
 * Life ERP (ADR 0029 › Area scores and dashboards): allows daily calendar chart mode (`calendar`, for daily `metric`
 * widgets) on dashboard widgets. Going down resets calendar widgets to `heatmap` before restoring the previous check
 * constraint.
 */
export class LifeErpCalendarChart1794441600000 implements MigrationInterface {
  name = 'LifeErpCalendarChart1794441600000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE life_dashboard_widgets
        DROP CONSTRAINT chk_life_dashboard_widgets_chart_kind,
        ADD CONSTRAINT chk_life_dashboard_widgets_chart_kind CHECK (chart IN (${CHARTS_BEFORE}, 'calendar'));
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      UPDATE life_dashboard_widgets SET chart = 'heatmap' WHERE chart = 'calendar';
      ALTER TABLE life_dashboard_widgets
        DROP CONSTRAINT IF EXISTS chk_life_dashboard_widgets_chart_kind,
        ADD CONSTRAINT chk_life_dashboard_widgets_chart_kind CHECK (chart IN (${CHARTS_BEFORE}));
    `);
  }
}
