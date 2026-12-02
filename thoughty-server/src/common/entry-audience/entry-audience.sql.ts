/**
 * Who may read an entry outside its writer's journal: the one rule every social read goes through (the feed and an
 * entry's permalink, comments, likes and saves, notifications, the real-time pushes, entries shared in messages).
 * Each helper is an SQL fragment over an entries alias and the reader as an SQL expression: a bound parameter
 * (`:viewerId`, `$1`) or a column (`c.user_id`), or `null` for someone who is not signed in (who reads public
 * entries alone). Subquery aliases start with `ea_`, so they never shadow the caller's.
 */

/**
 * The reader is one of the people the writer of the entry `e`, shared with selected people, chose: named one by
 * one or a member of a list it names, while they follow the writer with an approved follow and neither has blocked
 * the other. Unfollowing or a block takes them out at once, whatever the entry still names.
 */
function chosenReader(e: string, viewer: string): string {
  return `(EXISTS (
      SELECT 1 FROM user_follows ea_f
       WHERE ea_f.follower_id = ${viewer} AND ea_f.followed_id = ${e}.user_id AND ea_f.status = 'approved'
    )
    AND NOT EXISTS (
      SELECT 1 FROM user_blocks ea_b
       WHERE (ea_b.blocker_id = ${viewer} AND ea_b.blocked_id = ${e}.user_id)
          OR (ea_b.blocker_id = ${e}.user_id AND ea_b.blocked_id = ${viewer})
    )
    AND (EXISTS (SELECT 1 FROM entry_readers ea_r WHERE ea_r.entry_id = ${e}.id AND ea_r.reader_id = ${viewer})
      OR EXISTS (
        SELECT 1 FROM entry_reader_lists ea_l
          JOIN reader_list_members ea_m ON ea_m.list_id = ea_l.list_id
         WHERE ea_l.entry_id = ${e}.id AND ea_m.member_id = ${viewer}
      )))`;
}

/**
 * The entry `e`'s visibility lets the reader see it: a public entry, or one shared with selected people that is the
 * reader's own or that its writer chose them for. A private entry never.
 */
export function audienceIncludes(e: string, viewer: string | null): string {
  if (viewer === null) return `${e}.visibility = 'public'`;
  return `(${e}.visibility = 'public'
    OR (${e}.visibility = 'selected' AND (${e}.user_id = ${viewer} OR ${chosenReader(e, viewer)})))`;
}

/**
 * The writer `u` (an alias of `users`) may not share for now: moderation suspended them until a later moment, or
 * banned them for good. Their private journal is untouched; only what reaches someone else is.
 */
export function sharingRestricted(u: string): string {
  return `(${u}.sharing_banned_at IS NOT NULL OR ${u}.sharing_suspended_until > CURRENT_TIMESTAMP)`;
}

/**
 * The writer `u` (an alias of `users`) turned **Share in the public feed** off (ADR 0028): none of their entries is
 * public. Their entries shared with selected people still reach the people chosen.
 */
export function outOfPublicFeed(u: string): string {
  return `${u}.public_feed = false`;
}

/**
 * The entry `e` is in the feed for the reader: its audience includes them, moderation shows it, its writer is not
 * suspended or banned from sharing (nor out of the public feed, for a public entry), and it is neither archived nor
 * in the recycle bin. (Its writer's account and blocks for a public entry are the caller's: they join the writer
 * differently.)
 */
export function inFeedFor(e: string, viewer: string | null): string {
  return `${audienceIncludes(e, viewer)}
   AND ${e}.moderation_status = 'visible'
   AND ${e}.is_archived = false
   AND ${e}.deleted_at IS NULL
   AND NOT EXISTS (
     SELECT 1 FROM users ea_w
      WHERE ea_w.id = ${e}.user_id
        AND (${sharingRestricted('ea_w')} OR (${e}.visibility = 'public' AND ${outOfPublicFeed('ea_w')}))
   )`;
}

/**
 * Once a follow ends (the follower `$2` unfollowed the writer `$1`, was removed, or a block came between them), the
 * writer's entries and lists no longer name them, so following again does not give back what they read.
 */
export const FORGET_READER_SQL = `
  WITH entry_rows AS (
    DELETE FROM entry_readers er USING entries e
     WHERE e.id = er.entry_id AND e.user_id = $1 AND er.reader_id = $2
  )
  DELETE FROM reader_list_members m USING reader_lists l
   WHERE l.id = m.list_id AND l.user_id = $1 AND m.member_id = $2
`;
