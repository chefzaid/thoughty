import type { MigrationInterface, QueryRunner } from 'typeorm';

const KINDS_BEFORE = `'metric', 'latest', 'scores', 'wheel', 'log', 'goals', 'habits', 'activity', 'moods', 'events'`;

/**
 * Life ERP (ADR 0029 › Area scores and dashboards): a dashboard widget of the journal's tags (**`tags`**: the most used
 * over the last twelve months), which reads no metric, log, chart or span. Going down takes such widgets off first,
 * since the kinds before had none.
 */
export class LifeErpTagWidgets1793923200000 implements MigrationInterface {
  name = 'LifeErpTagWidgets1793923200000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE life_dashboard_widgets
        DROP CONSTRAINT chk_life_dashboard_widgets_kind,
        ADD CONSTRAINT chk_life_dashboard_widgets_kind CHECK (kind IN (${KINDS_BEFORE}, 'tags'));
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DELETE FROM life_dashboard_widgets WHERE kind = 'tags';
      ALTER TABLE life_dashboard_widgets
        DROP CONSTRAINT IF EXISTS chk_life_dashboard_widgets_kind,
        ADD CONSTRAINT chk_life_dashboard_widgets_kind CHECK (kind IN (${KINDS_BEFORE}));
    `);
  }
}
