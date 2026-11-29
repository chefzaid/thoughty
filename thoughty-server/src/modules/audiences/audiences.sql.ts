import { audienceIncludes } from '@/common/entry-audience';

/** A writer as a list or an audience shows them: `{ id, username, avatarUrl }` from the users alias `u`. */
const WRITER_JSON = `json_build_object('id', u.id, 'username', u.username, 'avatarUrl', u.avatar_url)`;

/**
 * Among the writers `$2`, the approved followers of `$1` whose accounts are not deleted, with no block either way:
 * the only writers an entry or a list can name.
 */
export const APPROVED_FOLLOWERS_SQL = `
  SELECT f.follower_id AS id
    FROM user_follows f
    JOIN users u ON u.id = f.follower_id AND u.deleted_at IS NULL
   WHERE f.followed_id = $1 AND f.status = 'approved' AND f.follower_id = ANY($2::int[])
     AND NOT EXISTS (
       SELECT 1 FROM user_blocks b
        WHERE (b.blocker_id = $1 AND b.blocked_id = f.follower_id) OR (b.blocker_id = f.follower_id AND b.blocked_id = $1)
     )
`;

/** Among the lists `$2`, those of the writer `$1`. */
export const OWN_LISTS_SQL = 'SELECT id FROM reader_lists WHERE user_id = $1 AND id = ANY($2::int[])';

/**
 * The writer `$1`'s lists (or only `$2` when given), by name, with their members whose accounts are not deleted and
 * how many entries outside the recycle bin use each.
 */
export const READER_LISTS_SQL = `
  SELECT l.id, l.name, l.created_at,
         (SELECT COALESCE(json_agg(${WRITER_JSON} ORDER BY lower(u.username), u.id), '[]'::json)
            FROM reader_list_members m
            JOIN users u ON u.id = m.member_id AND u.deleted_at IS NULL
           WHERE m.list_id = l.id) AS members,
         (SELECT COUNT(*)::int
            FROM entry_reader_lists el
            JOIN entries e ON e.id = el.entry_id AND e.deleted_at IS NULL
           WHERE el.list_id = l.id) AS entry_count
    FROM reader_lists l
   WHERE l.user_id = $1 AND ($2::int IS NULL OR l.id = $2)
   ORDER BY lower(l.name), l.id
`;

/** Sets the members of the list `$1` to the writers `$2`. */
export const REPLACE_LIST_MEMBERS_SQL = `
  WITH removed AS (DELETE FROM reader_list_members WHERE list_id = $1 AND member_id <> ALL($2::int[]))
  INSERT INTO reader_list_members (list_id, member_id)
  SELECT $1, member FROM unnest($2::int[]) AS member
  ON CONFLICT DO NOTHING
`;

/**
 * The audience of the writer `$1`'s entry `$2`: the writers chosen one by one (accounts not deleted), the lists
 * chosen, and everyone the shared rule lets read it now (`audienceIncludes`), the writer left out. No row when the
 * entry is not theirs or is in the recycle bin.
 */
export const ENTRY_AUDIENCE_SQL = `
  SELECT
    (SELECT COALESCE(json_agg(${WRITER_JSON} ORDER BY lower(u.username), u.id), '[]'::json)
       FROM entry_readers er JOIN users u ON u.id = er.reader_id AND u.deleted_at IS NULL
      WHERE er.entry_id = e.id) AS readers,
    (SELECT COALESCE(json_agg(json_build_object('id', l.id, 'name', l.name) ORDER BY lower(l.name), l.id), '[]'::json)
       FROM entry_reader_lists el JOIN reader_lists l ON l.id = el.list_id
      WHERE el.entry_id = e.id) AS lists,
    (SELECT COALESCE(array_agg(c.id ORDER BY c.id), '{}')
       FROM users c
      WHERE c.deleted_at IS NULL AND c.id <> e.user_id
        AND (c.id IN (SELECT reader_id FROM entry_readers WHERE entry_id = e.id)
          OR c.id IN (
            SELECT m.member_id FROM entry_reader_lists el JOIN reader_list_members m ON m.list_id = el.list_id
             WHERE el.entry_id = e.id
          ))
        AND ${audienceIncludes('e', 'c.id')}) AS reader_ids
    FROM entries e
   WHERE e.id = $2 AND e.user_id = $1 AND e.deleted_at IS NULL
`;

/** Takes every reader, chosen one by one or by list, away from the entries `$1`. */
export const CLEAR_ENTRY_AUDIENCE_SQL = `
  WITH readers AS (DELETE FROM entry_readers WHERE entry_id = ANY($1::int[]))
  DELETE FROM entry_reader_lists WHERE entry_id = ANY($1::int[])
`;

/** Gives the entries `$1` the writers `$2` one by one and the lists `$3` (after {@link CLEAR_ENTRY_AUDIENCE_SQL}). */
export const ADD_ENTRY_AUDIENCE_SQL = `
  WITH readers AS (
    INSERT INTO entry_readers (entry_id, reader_id)
    SELECT entry, reader FROM unnest($1::int[]) AS entry CROSS JOIN unnest($2::int[]) AS reader
    ON CONFLICT DO NOTHING
  )
  INSERT INTO entry_reader_lists (entry_id, list_id)
  SELECT entry, list FROM unnest($1::int[]) AS entry CROSS JOIN unnest($3::int[]) AS list
  ON CONFLICT DO NOTHING
`;
