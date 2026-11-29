import { audienceIncludes, FORGET_READER_SQL, inFeedFor, sharingRestricted } from './entry-audience.sql';

describe('entry audience rule', () => {
  it('lets someone signed out read public entries alone', () => {
    expect(audienceIncludes('e', null)).toBe("e.visibility = 'public'");
    expect(inFeedFor('se', null)).toContain("se.visibility = 'public'");
    expect(inFeedFor('se', null)).not.toContain('selected');
  });

  it('lets a reader read a public entry, their own shared with selected people, or one they were chosen for while following', () => {
    const sql = audienceIncludes('e', '$1');
    expect(sql).toContain("e.visibility = 'public'");
    expect(sql).toContain("e.visibility = 'selected' AND (e.user_id = $1 OR");
    expect(sql).toContain("ea_f.follower_id = $1 AND ea_f.followed_id = e.user_id AND ea_f.status = 'approved'");
    expect(sql).toContain('ea_b.blocker_id = $1 AND ea_b.blocked_id = e.user_id');
    expect(sql).toContain('ea_b.blocker_id = e.user_id AND ea_b.blocked_id = $1');
    expect(sql).toContain('ea_r.entry_id = e.id AND ea_r.reader_id = $1');
    expect(sql).toContain('JOIN reader_list_members ea_m ON ea_m.list_id = ea_l.list_id');
    expect(sql).not.toContain("'private'");
  });

  it('keeps moderation, the archive and the recycle bin in the feed rule', () => {
    const sql = inFeedFor('e', 'c.user_id');
    expect(sql).toContain('ea_r.reader_id = c.user_id');
    expect(sql).toContain("e.moderation_status = 'visible'");
    expect(sql).toContain('e.is_archived = false');
    expect(sql).toContain('e.deleted_at IS NULL');
  });

  it('keeps out the entries of a writer suspended or banned from sharing', () => {
    expect(sharingRestricted('u')).toBe('(u.sharing_banned_at IS NOT NULL OR u.sharing_suspended_until > CURRENT_TIMESTAMP)');
    expect(inFeedFor('e', '$1')).toContain(
      `NOT EXISTS (SELECT 1 FROM users ea_w WHERE ea_w.id = e.user_id AND ${sharingRestricted('ea_w')})`,
    );
  });

  it('forgets a former follower in the writer’s entries and lists alone', () => {
    expect(FORGET_READER_SQL).toContain('DELETE FROM entry_readers er USING entries e');
    expect(FORGET_READER_SQL).toContain('e.user_id = $1 AND er.reader_id = $2');
    expect(FORGET_READER_SQL).toContain('l.user_id = $1 AND m.member_id = $2');
  });
});
