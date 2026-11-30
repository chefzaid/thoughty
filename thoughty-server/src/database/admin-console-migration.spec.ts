import type { QueryRunner } from 'typeorm';
import { AdminConsole1791504000000 } from './migrations/1791504000000-admin-console';

describe('AdminConsole1791504000000', () => {
  const queryRunner = { query: jest.fn() } as unknown as QueryRunner;
  const sql = () => (queryRunner.query as jest.Mock).mock.calls[0][0] as string;

  beforeEach(() => jest.clearAllMocks());

  it('creates the deployment settings, the admin audit log and the usage period index', async () => {
    await new AdminConsole1791504000000().up(queryRunner);

    expect(queryRunner.query).toHaveBeenCalledTimes(1);
    expect(sql()).toContain('CREATE TABLE app_settings');
    expect(sql()).toContain('key VARCHAR(100) PRIMARY KEY');
    expect(sql()).toContain('updated_by INTEGER NULL REFERENCES users(id) ON DELETE SET NULL');
    expect(sql()).toContain('CREATE TABLE admin_actions');
    expect(sql()).toContain("'ai_model_set', 'ai_model_clear', 'ai_disable', 'ai_enable'");
    expect(sql()).toContain('admin_id INTEGER NULL REFERENCES users(id) ON DELETE SET NULL');
    expect(sql()).toContain('writer_id INTEGER NULL REFERENCES users(id) ON DELETE CASCADE');
    expect(sql()).toContain("CHECK ((action IN ('ai_disable', 'ai_enable')) = (note IS NOT NULL))");
    expect(sql()).toContain("CHECK ((action = 'ai_model_set') = (model IS NOT NULL))");
    expect(sql()).toContain('CREATE INDEX idx_ai_usage_events_created_at ON ai_usage_events(created_at)');
  });

  it('drops the index and both tables', async () => {
    await new AdminConsole1791504000000().down(queryRunner);

    expect(sql()).toContain('DROP INDEX IF EXISTS idx_ai_usage_events_created_at');
    expect(sql().indexOf('DROP TABLE IF EXISTS admin_actions')).toBeLessThan(sql().indexOf('DROP TABLE IF EXISTS app_settings'));
  });
});
