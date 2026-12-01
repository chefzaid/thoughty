import type { QueryRunner } from 'typeorm';
import { SharedAiChats1791763200000 } from './migrations/1791763200000-shared-ai-chats';

describe('SharedAiChats1791763200000', () => {
  const queryRunner = { query: jest.fn() } as unknown as QueryRunner;
  const sql = () => (queryRunner.query as jest.Mock).mock.calls[0][0] as string;

  beforeEach(() => jest.clearAllMocks());

  it('keeps one shared copy per entry, gone with the entry or the account, and its likes and comments with it', async () => {
    await new SharedAiChats1791763200000().up(queryRunner);

    expect(queryRunner.query).toHaveBeenCalledTimes(1);
    expect(sql()).toContain('CREATE TABLE shared_ai_chats');
    expect(sql()).toContain('entry_id INTEGER NOT NULL REFERENCES entries(id) ON DELETE CASCADE');
    expect(sql()).toContain('CONSTRAINT uq_shared_ai_chats_entry UNIQUE (entry_id)');
    expect(sql()).toContain('shared_chat_id INTEGER NOT NULL REFERENCES shared_ai_chats(id) ON DELETE CASCADE');
    expect(sql()).toContain('PRIMARY KEY (shared_chat_id, user_id)');
    expect(sql()).toContain('content VARCHAR(1000) NOT NULL');
    expect(sql().match(/REFERENCES users\(id\) ON DELETE CASCADE/g)).toHaveLength(3);
    // Who may read it is never stored: it is the entry's audience, read when it is read
    expect(sql()).not.toMatch(/visibility|audience/);
  });

  it('lets a reader report the entry and its chat once each, and an admin remove the chat', async () => {
    await new SharedAiChats1791763200000().up(queryRunner);

    expect(sql()).toContain("ADD COLUMN subject VARCHAR(8) NOT NULL DEFAULT 'entry'");
    expect(sql()).toContain("CHECK (subject IN ('entry', 'ai_chat'))");
    expect(sql()).toContain('DROP CONSTRAINT uq_entry_reports_entry_reporter,');
    expect(sql()).toContain('UNIQUE (entry_id, reporter_id, subject)');
    expect(sql()).toContain("'lift', 'remove_ai_chat'");
  });

  it('drops the chats, their reports and removals on the way down', async () => {
    await new SharedAiChats1791763200000().down(queryRunner);

    expect(sql()).toContain("DELETE FROM moderation_actions WHERE action = 'remove_ai_chat'");
    expect(sql()).toContain("DELETE FROM entry_reports WHERE subject = 'ai_chat'");
    expect(sql()).toContain('ADD CONSTRAINT uq_entry_reports_entry_reporter UNIQUE (entry_id, reporter_id)');
    expect(sql()).not.toContain("'lift', 'remove_ai_chat'");
    expect(sql()).toContain('DROP TABLE IF EXISTS shared_ai_chats;');
  });
});
