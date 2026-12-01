import type { QueryRunner } from 'typeorm';
import { SharedDiaries1791849600000 } from './migrations/1791849600000-shared-diaries';

describe('SharedDiaries1791849600000', () => {
  const queryRunner = { query: jest.fn() } as unknown as QueryRunner;
  const sql = () => (queryRunner.query as jest.Mock).mock.calls[0][0] as string;

  beforeEach(() => jest.clearAllMocks());

  it('keeps one membership per diary and writer, gone with the diary or the account', async () => {
    await new SharedDiaries1791849600000().up(queryRunner);

    expect(queryRunner.query).toHaveBeenCalledTimes(1);
    expect(sql()).toContain('CREATE TABLE diary_members');
    expect(sql()).toContain('diary_id INTEGER NOT NULL REFERENCES diaries(id) ON DELETE CASCADE');
    expect(sql()).toContain('user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE');
    expect(sql()).toContain("CHECK (role IN ('owner', 'coWriter'))");
    expect(sql()).toContain("CHECK (status IN ('invited', 'active'))");
    expect(sql()).toContain('invited_by INTEGER NULL REFERENCES users(id) ON DELETE SET NULL');
    expect(sql()).toContain('CONSTRAINT uq_diary_members_diary_user UNIQUE (diary_id, user_id)');
    expect(sql()).toContain('CREATE INDEX idx_diary_members_user_status ON diary_members(user_id, status)');
  });

  it('records who replaced each version, the writer for every version so far', async () => {
    await new SharedDiaries1791849600000().up(queryRunner);

    expect(sql()).toContain('ALTER TABLE entry_revisions ADD COLUMN edited_by INTEGER NULL REFERENCES users(id) ON DELETE SET NULL');
    expect(sql()).toContain('UPDATE entry_revisions SET edited_by = user_id');
  });

  it('remembers who wrote an entry a co-writer left behind', async () => {
    await new SharedDiaries1791849600000().up(queryRunner);

    expect(sql()).toContain('ADD COLUMN former_author_id INTEGER NULL REFERENCES users(id) ON DELETE SET NULL');
    expect(sql()).toContain('ADD COLUMN by_former_member BOOLEAN NOT NULL DEFAULT false');
    expect(sql()).toContain('WHERE former_author_id IS NOT NULL');
  });

  it('moves the journal list’s version on with the memberships and the names of who wrote its entries', async () => {
    await new SharedDiaries1791849600000().up(queryRunner);

    expect(sql()).toContain('CREATE CONSTRAINT TRIGGER trg_diary_members_entry_list_version');
    expect(sql()).toContain('ON diary_members');
    expect(sql()).toContain('FOR EACH ROW EXECUTE FUNCTION entry_list_changed()');
    expect(sql()).toContain('CREATE CONSTRAINT TRIGGER trg_users_entry_list_version');
    expect(sql()).toContain('AFTER UPDATE OF username, avatar_url ON users');
    expect(sql()).toContain('SELECT DISTINCT user_id FROM entries WHERE former_author_id = NEW.id');
  });

  it('drops the columns and the memberships on the way down', async () => {
    await new SharedDiaries1791849600000().down(queryRunner);

    expect(sql()).toContain('DROP TRIGGER IF EXISTS trg_users_entry_list_version ON users');
    expect(sql()).toContain('DROP FUNCTION IF EXISTS entry_list_author_changed()');
    expect(sql()).toContain('DROP TRIGGER IF EXISTS trg_diary_members_entry_list_version ON diary_members');

    expect(sql()).toContain('DROP COLUMN IF EXISTS by_former_member, DROP COLUMN IF EXISTS former_author_id');
    expect(sql()).toContain('ALTER TABLE entry_revisions DROP COLUMN IF EXISTS edited_by');
    expect(sql()).toContain('DROP TABLE IF EXISTS diary_members');
  });
});
