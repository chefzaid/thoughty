import type { QueryRunner } from 'typeorm';
import { PushSubscriptions1791676800000 } from './migrations/1791676800000-push-subscriptions';

describe('PushSubscriptions1791676800000', () => {
  const queryRunner = { query: jest.fn() } as unknown as QueryRunner;
  const sql = () => (queryRunner.query as jest.Mock).mock.calls[0][0] as string;

  beforeEach(() => jest.clearAllMocks());

  it('keeps one row per push endpoint, owned by a writer and gone with the account', async () => {
    await new PushSubscriptions1791676800000().up(queryRunner);

    expect(queryRunner.query).toHaveBeenCalledTimes(1);
    expect(sql()).toContain('CREATE TABLE push_subscriptions');
    expect(sql()).toContain('user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE');
    expect(sql()).toContain('CONSTRAINT uq_push_subscriptions_endpoint UNIQUE (endpoint)');
    expect(sql()).toContain('CREATE INDEX idx_push_subscriptions_user ON push_subscriptions(user_id)');
    // No user agent: the browser and system names only
    expect(sql()).not.toMatch(/user_agent/i);
  });

  it('lets the reminder scan find rows due for push alone', async () => {
    await new PushSubscriptions1791676800000().up(queryRunner);

    expect(sql()).toContain('DROP INDEX IF EXISTS idx_writing_reminder_emails_due');
    expect(sql()).toContain('CREATE INDEX idx_writing_reminder_emails_next_send ON writing_reminder_emails(next_send_at)');
  });

  it('puts the partial index back and drops the devices on the way down', async () => {
    await new PushSubscriptions1791676800000().down(queryRunner);

    expect(sql()).toContain('DROP INDEX IF EXISTS idx_writing_reminder_emails_next_send');
    expect(sql()).toContain('ON writing_reminder_emails(next_send_at) WHERE enabled');
    expect(sql()).toContain('DROP TABLE IF EXISTS push_subscriptions');
  });
});
