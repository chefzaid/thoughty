import type { QueryRunner } from 'typeorm';
import { GroupConversations1791072000000 } from './migrations/1791072000000-group-conversations';

describe('GroupConversations1791072000000', () => {
  const queryRunner = { query: jest.fn() } as unknown as QueryRunner;
  const sql = () => (queryRunner.query as jest.Mock).mock.calls[0][0] as string;

  beforeEach(() => jest.clearAllMocks());

  it('marks a group, its optional name and its creator among its members, kept apart from one-to-one conversations', async () => {
    await new GroupConversations1791072000000().up(queryRunner);

    expect(queryRunner.query).toHaveBeenCalledTimes(1);
    expect(sql()).toContain('ADD COLUMN is_group BOOLEAN NOT NULL DEFAULT false');
    expect(sql()).toContain('ADD COLUMN name VARCHAR(80)');
    expect(sql()).toContain('is_group AND direct_low_id IS NULL AND direct_high_id IS NULL');
    expect(sql()).toContain('NOT is_group AND direct_low_id IS NOT NULL AND direct_high_id IS NOT NULL AND name IS NULL');
    expect(sql()).toContain(
      'ALTER TABLE conversation_members ADD COLUMN is_creator BOOLEAN NOT NULL DEFAULT false',
    );
    expect(sql()).toContain(
      'CREATE UNIQUE INDEX uq_conversation_members_creator ON conversation_members(conversation_id) WHERE is_creator',
    );
  });

  it('deletes the groups and drops the columns', async () => {
    await new GroupConversations1791072000000().down(queryRunner);

    expect(sql()).toContain('DELETE FROM conversations WHERE is_group');
    expect(sql()).toContain('DROP INDEX IF EXISTS uq_conversation_members_creator');
    expect(sql()).toContain('ALTER TABLE conversation_members DROP COLUMN IF EXISTS is_creator');
    expect(sql()).toContain('DROP CONSTRAINT IF EXISTS chk_conversations_kind');
    expect(sql()).toContain('DROP COLUMN IF EXISTS is_group');
  });
});
