import type { QueryRunner } from 'typeorm';
import { EntryDiaries1792108800000 } from './migrations/1792108800000-entry-diaries';

describe('EntryDiaries1792108800000', () => {
  const queryRunner = { query: jest.fn() } as unknown as QueryRunner;
  const sql = () => (queryRunner.query as jest.Mock).mock.calls[0][0] as string;

  beforeEach(() => jest.clearAllMocks());

  it('links an entry to its other diaries, gone with the entry or the diary', async () => {
    await new EntryDiaries1792108800000().up(queryRunner);

    expect(queryRunner.query).toHaveBeenCalledTimes(1);
    expect(sql()).toContain('CREATE TABLE entry_diaries');
    expect(sql()).toContain('entry_id INTEGER NOT NULL REFERENCES entries(id) ON DELETE CASCADE');
    expect(sql()).toContain('diary_id INTEGER NOT NULL REFERENCES diaries(id) ON DELETE CASCADE');
    expect(sql()).toContain('CONSTRAINT pk_entry_diaries PRIMARY KEY (entry_id, diary_id)');
    expect(sql()).toContain('CREATE INDEX idx_entry_diaries_diary ON entry_diaries(diary_id, entry_id)');
  });

  it('keeps no link to the home, none of an entry that changes hands, and none of a co-writer who left', async () => {
    await new EntryDiaries1792108800000().up(queryRunner);

    expect(sql()).toContain('BEFORE INSERT OR UPDATE ON entry_diaries');
    expect(sql()).toContain('AFTER UPDATE OF diary_id, user_id ON entries');
    expect(sql()).toContain('DELETE FROM entry_diaries WHERE entry_id = NEW.id AND diary_id = NEW.diary_id');
    expect(sql()).toContain("WHEN (OLD.role = 'coWriter')");
    expect(sql()).toContain('ed.diary_id = OLD.diary_id AND e.user_id = OLD.user_id');
  });

  it('moves the list version on and tells the shared diaries an entry is shown in', async () => {
    await new EntryDiaries1792108800000().up(queryRunner);

    expect(sql()).toContain('CREATE CONSTRAINT TRIGGER trg_entry_diaries_entry_list_version');
    expect(sql()).toContain('PERFORM bump_entry_list_version((SELECT user_id FROM diaries WHERE id = link.diary_id))');
    expect(sql()).toContain('CREATE OR REPLACE FUNCTION shared_diary_entry_changed()');
    expect(sql()).toContain('CREATE OR REPLACE FUNCTION shared_diary_attachment_changed()');
  });

  it('puts the real-time functions back and drops the links on the way down', async () => {
    await new EntryDiaries1792108800000().down(queryRunner);

    expect(sql()).toContain('CREATE OR REPLACE FUNCTION shared_diary_entry_changed()');
    expect(sql()).not.toContain('entry_diaries ed');
    expect(sql()).toContain('DROP TRIGGER IF EXISTS trg_entries_home_changed ON entries');
    expect(sql()).toContain('DROP TRIGGER IF EXISTS trg_diary_members_links_ended ON diary_members');
    expect(sql()).toContain('DROP TABLE IF EXISTS entry_diaries');
  });
});
