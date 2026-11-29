import type { QueryRunner } from 'typeorm';
import { EntryAudiences1791244800000 } from './migrations/1791244800000-entry-audiences';

describe('EntryAudiences1791244800000', () => {
  const queryRunner = { query: jest.fn() } as unknown as QueryRunner;
  const sql = () => (queryRunner.query as jest.Mock).mock.calls[0][0] as string;

  beforeEach(() => jest.clearAllMocks());

  it('adds the reader lists, named once per writer whatever the case, and the readers of each entry', async () => {
    await new EntryAudiences1791244800000().up(queryRunner);

    expect(queryRunner.query).toHaveBeenCalledTimes(1);
    expect(sql()).toContain('CREATE TABLE reader_lists');
    expect(sql()).toContain('name VARCHAR(60) NOT NULL');
    expect(sql()).toContain('CREATE UNIQUE INDEX uq_reader_lists_user_name ON reader_lists (user_id, lower(name))');
    expect(sql()).toContain('list_id INTEGER NOT NULL REFERENCES reader_lists(id) ON DELETE CASCADE');
    expect(sql()).toContain('member_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE');
    expect(sql()).toContain('reader_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE');
    expect(sql()).toContain('entry_id INTEGER NOT NULL REFERENCES entries(id) ON DELETE CASCADE');
    expect(sql()).toContain('CREATE TABLE entry_reader_lists');
    expect(sql()).toContain('CREATE INDEX idx_entry_readers_reader ON entry_readers(reader_id)');
    expect(sql()).toContain('CREATE INDEX idx_entry_reader_lists_list ON entry_reader_lists(list_id)');
    expect(sql()).toContain('CREATE INDEX idx_reader_list_members_member ON reader_list_members(member_id)');
    // Saved lists keep an entry shared with selected people, as they keep a public one
    expect(sql()).toContain('DROP TRIGGER IF EXISTS trg_entries_drop_unshown_saves ON entries');
    expect(sql()).toContain("NEW.visibility NOT IN ('public', 'selected')");
  });

  it('makes the entries shared with selected people private before dropping their readers', async () => {
    await new EntryAudiences1791244800000().down(queryRunner);

    expect(sql().indexOf("UPDATE entries SET visibility = 'private' WHERE visibility = 'selected'")).toBeLessThan(
      sql().indexOf('DROP TABLE IF EXISTS entry_readers'),
    );
    expect(sql()).toContain('DROP TABLE IF EXISTS entry_reader_lists');
    expect(sql()).toContain('DROP TABLE IF EXISTS reader_list_members');
    expect(sql()).toContain('DROP TABLE IF EXISTS reader_lists');
    expect(sql()).toContain("NEW.visibility <> 'public'");
    expect(sql()).not.toContain("NOT IN ('public', 'selected')");
  });
});
