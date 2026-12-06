import type { MigrationInterface, QueryRunner } from 'typeorm';

const KINDS_BEFORE = `'metric', 'latest', 'scores', 'wheel', 'log', 'goals', 'habits', 'activity', 'moods'`;

/**
 * Life ERP slice 14b (ADR 0029 › Area scores and dashboards): a dashboard widget of the writer's life events
 * (**`events`**: the latest ones and the year's achievements and misfortunes), which reads no metric, log, chart or span.
 * Going down takes such widgets off first, since the kinds before had none.
 */
export class LifeErpEventWidgets1793491200000 implements MigrationInterface {
  name = 'LifeErpEventWidgets1793491200000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE life_dashboard_widgets
        DROP CONSTRAINT chk_life_dashboard_widgets_kind,
        ADD CONSTRAINT chk_life_dashboard_widgets_kind CHECK (kind IN (${KINDS_BEFORE}, 'events'));
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DELETE FROM life_dashboard_widgets WHERE kind = 'events';
      ALTER TABLE life_dashboard_widgets
        DROP CONSTRAINT IF EXISTS chk_life_dashboard_widgets_kind,
        ADD CONSTRAINT chk_life_dashboard_widgets_kind CHECK (kind IN (${KINDS_BEFORE}));
    `);
  }
}
