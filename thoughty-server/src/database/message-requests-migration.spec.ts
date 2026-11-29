import type { QueryRunner } from 'typeorm';
import { MessageRequests1791158400000 } from './migrations/1791158400000-message-requests';

describe('MessageRequests1791158400000', () => {
  const queryRunner = { query: jest.fn() } as unknown as QueryRunner;
  const sql = () => (queryRunner.query as jest.Mock).mock.calls[0][0] as string;

  beforeEach(() => jest.clearAllMocks());

  it('adds the switch, off for every account, and a request state naming its sender on one-to-one conversations', async () => {
    await new MessageRequests1791158400000().up(queryRunner);

    expect(queryRunner.query).toHaveBeenCalledTimes(1);
    expect(sql()).toContain(
      'ALTER TABLE users ADD COLUMN message_requests_enabled BOOLEAN NOT NULL DEFAULT false',
    );
    expect(sql()).toContain('ADD COLUMN request_status VARCHAR(8)');
    expect(sql()).toContain('ADD COLUMN requested_by_id INTEGER');
    expect(sql()).toContain('request_status IS NULL AND requested_by_id IS NULL');
    expect(sql()).toContain("request_status IN ('pending', 'accepted', 'declined') AND NOT is_group");
    expect(sql()).toContain('requested_by_id IN (direct_low_id, direct_high_id)');
  });

  it('deletes the requests not accepted before dropping the columns, so none becomes a conversation', async () => {
    await new MessageRequests1791158400000().down(queryRunner);

    expect(sql().indexOf("DELETE FROM conversations WHERE request_status IN ('pending', 'declined')")).toBeLessThan(
      sql().indexOf('DROP COLUMN IF EXISTS request_status'),
    );
    expect(sql()).toContain('DROP CONSTRAINT IF EXISTS chk_conversations_request');
    expect(sql()).toContain('DROP COLUMN IF EXISTS requested_by_id');
    expect(sql()).toContain('ALTER TABLE users DROP COLUMN IF EXISTS message_requests_enabled');
  });
});
