import type { QueryRunner } from 'typeorm';
import { EntryReports1791331200000 } from './migrations/1791331200000-entry-reports';

describe('EntryReports1791331200000', () => {
  const queryRunner = { query: jest.fn() } as unknown as QueryRunner;
  const sql = () => (queryRunner.query as jest.Mock).mock.calls[0][0] as string;

  beforeEach(() => jest.clearAllMocks());

  it('adds the admin flag, the sharing restrictions, the reports and the audit log', async () => {
    await new EntryReports1791331200000().up(queryRunner);

    expect(queryRunner.query).toHaveBeenCalledTimes(1);
    expect(sql()).toContain('ADD COLUMN is_admin BOOLEAN NOT NULL DEFAULT false');
    expect(sql()).toContain('ADD COLUMN sharing_suspended_until TIMESTAMPTZ NULL');
    expect(sql()).toContain('ADD COLUMN sharing_banned_at TIMESTAMPTZ NULL');
    expect(sql()).toContain('CREATE TABLE entry_reports');
    expect(sql()).toContain('entry_id INTEGER NOT NULL REFERENCES entries(id) ON DELETE CASCADE');
    // A reporter's account going keeps the report, without who sent it
    expect(sql()).toContain('reporter_id INTEGER NULL REFERENCES users(id) ON DELETE SET NULL');
    expect(sql()).toContain('CONSTRAINT uq_entry_reports_entry_reporter UNIQUE (entry_id, reporter_id)');
    expect(sql()).toContain("'violence', 'hate', 'harassment', 'self_harm', 'sexual', 'spam', 'other'");
    expect(sql()).toContain('note VARCHAR(500) NULL');
    expect(sql()).toContain("CHECK ((ai_status = 'checked') = (ai_severity IS NOT NULL))");
    expect(sql()).toContain("CREATE INDEX idx_entry_reports_open ON entry_reports(entry_id) WHERE status = 'open'");
    expect(sql()).toContain('CREATE TABLE moderation_actions');
    expect(sql()).toContain('admin_id INTEGER NULL REFERENCES users(id) ON DELETE SET NULL');
    expect(sql()).toContain('writer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE');
    expect(sql()).toContain('entry_id INTEGER NULL REFERENCES entries(id) ON DELETE SET NULL');
    expect(sql()).toContain("CHECK ((action = 'request_private') = (deadline IS NOT NULL))");
    expect(sql()).toContain("CHECK ((action = 'suspend') = (until IS NOT NULL))");
    expect(sql()).toContain("WHERE action = 'request_private' AND settled_at IS NULL");
  });

  it('drops the audit log and the reports before the columns', async () => {
    await new EntryReports1791331200000().down(queryRunner);

    expect(sql().indexOf('DROP TABLE IF EXISTS moderation_actions')).toBeLessThan(
      sql().indexOf('DROP TABLE IF EXISTS entry_reports'),
    );
    expect(sql().indexOf('DROP TABLE IF EXISTS entry_reports')).toBeLessThan(sql().indexOf('DROP COLUMN IF EXISTS is_admin'));
    expect(sql()).toContain('DROP COLUMN IF EXISTS sharing_suspended_until');
    expect(sql()).toContain('DROP COLUMN IF EXISTS sharing_banned_at');
  });
});
