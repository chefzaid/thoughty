/**
 * The SQL of shared diaries (ADR 0026). A diary's members are its owner, added with the first invite, and the
 * co-writers they invited; `$1` is always the writer the statement is for.
 */

/** Writer columns a member list shows: never more than the feed shows of a writer. */
const WRITER_JSON = `json_build_object('id', mu.id, 'username', mu.username, 'avatarUrl', mu.avatar_url)`;

/**
 * The members of the diary `$2` as the member `$1` sees them: the owner, the co-writers and the pending invites,
 * leaving out deleted accounts, and writers blocked either way with the reader (whom they no longer share it with).
 */
export const DIARY_MEMBERS_SQL = `
  SELECT ${WRITER_JSON} AS writer, m.role, m.status, m.created_at, m.joined_at
    FROM diary_members m
    JOIN users mu ON mu.id = m.user_id AND mu.deleted_at IS NULL
   WHERE m.diary_id = $2
     AND NOT EXISTS (
       SELECT 1 FROM user_blocks mb
        WHERE (mb.blocker_id = $1 AND mb.blocked_id = m.user_id) OR (mb.blocker_id = m.user_id AND mb.blocked_id = $1)
     )
   ORDER BY m.role = 'owner' DESC, m.status = 'active' DESC, lower(mu.username)
`;

/** The reader's own membership of the diary `$2`, with the diary's owner. */
export const OWN_MEMBERSHIP_SQL = `
  SELECT m.role, m.status, d.user_id AS owner_id
    FROM diary_members m
    JOIN diaries d ON d.id = m.diary_id
   WHERE m.diary_id = $2 AND m.user_id = $1
`;

/** How many writers the diary `$1` holds or has invited, its owner included. */
export const MEMBER_COUNT_SQL = 'SELECT COUNT(*)::int AS count FROM diary_members WHERE diary_id = $1';

/**
 * Why the owner `$1` cannot share the diary `$2`: it is their default diary, it is locked, or it holds their
 * memoir. No row: the diary is not theirs.
 */
export const SHAREABLE_DIARY_SQL = `
  SELECT d.is_default OR d.is_locked OR EXISTS (SELECT 1 FROM memoir_programs mp WHERE mp.diary_id = d.id) AS refused
    FROM diaries d
   WHERE d.id = $2 AND d.user_id = $1
`;

/**
 * The diaries shared with the co-writer `$1` (active), with their owner, in the order they joined them. A diary
 * whose owner's account is deleted or who is blocked either way is not listed.
 */
export const SHARED_WITH_ME_SQL = `
  SELECT d.id, d.user_id, d.name, d.icon, d.color, d.ai_mode, d.default_template_id, d.created_at, m.joined_at,
         json_build_object('id', mu.id, 'username', mu.username, 'avatarUrl', mu.avatar_url) AS owner,
         (SELECT COUNT(*)::int FROM diary_members c WHERE c.diary_id = d.id AND c.role = 'coWriter' AND c.status = 'active')
           AS co_writer_count
    FROM diary_members m
    JOIN diaries d ON d.id = m.diary_id
    JOIN users mu ON mu.id = d.user_id AND mu.deleted_at IS NULL
   WHERE m.user_id = $1 AND m.role = 'coWriter' AND m.status = 'active'
     AND NOT EXISTS (
       SELECT 1 FROM user_blocks mb
        WHERE (mb.blocker_id = $1 AND mb.blocked_id = d.user_id) OR (mb.blocker_id = d.user_id AND mb.blocked_id = $1)
     )
   ORDER BY m.joined_at, d.id
`;

/** The invites waiting for the writer `$1`: the diary, and who sent each. */
export const PENDING_INVITES_SQL = `
  SELECT d.id AS diary_id, d.name, d.icon, d.color, m.created_at,
         json_build_object('id', mu.id, 'username', mu.username, 'avatarUrl', mu.avatar_url) AS owner
    FROM diary_members m
    JOIN diaries d ON d.id = m.diary_id
    JOIN users mu ON mu.id = d.user_id AND mu.deleted_at IS NULL
   WHERE m.user_id = $1 AND m.status = 'invited'
   ORDER BY m.created_at DESC, d.id DESC
`;

/** How many active co-writers each of the writer `$1`'s diaries has, for the diaries list. */
export const CO_WRITER_COUNTS_SQL = `
  SELECT m.diary_id, COUNT(*)::int AS count
    FROM diary_members m
    JOIN diaries d ON d.id = m.diary_id AND d.user_id = $1
   WHERE m.role = 'coWriter' AND m.status = 'active'
   GROUP BY m.diary_id
`;

/** The writer `$1`'s default diary, where entries they take out of a shared diary go. */
export const DEFAULT_DIARY_OF_SQL = 'SELECT d.id FROM diaries d WHERE d.user_id = $1 AND d.is_default ORDER BY d.id LIMIT 1';
