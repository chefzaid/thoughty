import type { QueryRunner } from 'typeorm';
import { AppWideSettings1792022400000 } from './migrations/1792022400000-app-wide-settings';

describe('AppWideSettings1792022400000', () => {
  const queryRunner = { query: jest.fn() } as unknown as QueryRunner;
  const sql = () => (queryRunner.query as jest.Mock).mock.calls[0][0] as string;

  beforeEach(() => jest.clearAllMocks());

  it('logs the new settings with their key, values and an optional note', async () => {
    await new AppWideSettings1792022400000().up(queryRunner);

    expect(queryRunner.query).toHaveBeenCalledTimes(1);
    expect(sql()).toContain('ADD COLUMN setting VARCHAR(100) NULL');
    expect(sql()).toContain('ADD COLUMN previous_value TEXT NULL');
    expect(sql()).toContain('ADD COLUMN value TEXT NULL');
    expect(sql()).toContain(
      "CHECK (action IN ('ai_model_set', 'ai_model_clear', 'ai_disable', 'ai_enable', 'banner_publish', 'banner_unpublish', 'maintenance_on', 'maintenance_off', 'limit_set', 'limit_reset'))",
    );
    expect(sql()).toContain("WHEN action IN ('ai_disable', 'ai_enable') THEN note IS NOT NULL");
    expect(sql()).toContain("WHEN action IN ('ai_model_set', 'ai_model_clear') THEN note IS NULL");
    expect(sql()).toContain('= (setting IS NOT NULL)');
  });

  it('forgets the new settings and their log rows, then restores the earlier checks', async () => {
    await new AppWideSettings1792022400000().down(queryRunner);

    expect(sql()).toContain("DELETE FROM app_settings WHERE key IN ('announcement', 'maintenance') OR key LIKE 'limit.%'");
    expect(sql().indexOf('DELETE FROM admin_actions')).toBeLessThan(sql().indexOf('DROP COLUMN setting'));
    expect(sql()).toContain("CHECK ((action IN ('ai_disable', 'ai_enable')) = (note IS NOT NULL))");
  });
});
