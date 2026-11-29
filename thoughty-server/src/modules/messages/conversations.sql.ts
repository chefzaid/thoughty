/**
 * The SQL behind messages between writers, with the reader as `$1`. A one-to-one conversation shows only while its
 * other writer's account is not deleted and neither has blocked the other; a writer may write in it only while
 * they follow each other, both follows approved. A group shows to its members, who may all write in it; within
 * it, the messages of a writer blocked either way, or whose account is deleted, are left out for the reader.
 * A one-to-one conversation begun as a message request is shown to its sender as waiting, and to the writer it
 * was sent to in their Requests (see {@link requestToReader}) until they accept it; once declined, it is gone
 * for them.
 */

import { inFeedFor } from '@/common/entry-audience';

/** The writer in `column` and the reader follow each other, both follows approved. */
export function followEachOther(column: string): string {
  return `(EXISTS (
      SELECT 1 FROM user_follows fo
       WHERE fo.follower_id = $1 AND fo.followed_id = ${column} AND fo.status = 'approved'
    ) AND EXISTS (
      SELECT 1 FROM user_follows fb
       WHERE fb.follower_id = ${column} AND fb.followed_id = $1 AND fb.status = 'approved'
    ))`;
}

/**
 * The conversation `c` is a message request sent to the reader that they have not accepted: waiting in their
 * Requests, or declined. NULL (not true) for any other conversation, so test it with `IS NOT TRUE` to leave such
 * requests out.
 */
export function requestToReader(c: string): string {
  return `(${c}.request_status IN ('pending', 'declined') AND ${c}.requested_by_id <> $1)`;
}

/**
 * The entry `e` is in the public feed, for anyone: public, visible to moderation, not archived and outside the
 * recycle bin (`inFeedFor` without a reader).
 */
export function inPublicFeed(e: string): string {
  return inFeedFor(e, null);
}

/** Neither the reader nor the writer in `column` has blocked the other. */
export function notBlockedEitherWay(column: string): string {
  return `NOT EXISTS (
    SELECT 1 FROM user_blocks ub
     WHERE (ub.blocker_id = $1 AND ub.blocked_id = ${column})
        OR (ub.blocked_id = $1 AND ub.blocker_id = ${column})
  )`;
}

/**
 * The message in `message` is still there for the reader, whose membership is `member`: newer than when they last
 * deleted the conversation for themselves, and not one they deleted alone. The other writers keep it either way.
 */
export function keptByReader(message: string, member: string): string {
  return `${message}.id > ${member}.deleted_up_to_message_id
    AND NOT EXISTS (
      SELECT 1 FROM message_deletions md WHERE md.message_id = ${message}.id AND md.user_id = $1
    )`;
}

/**
 * The message in `message` shows to the reader, whose membership is `member`: they still have it, and its writer
 * is the reader or a writer neither blocked by them nor blocking them, whose account is not deleted. Only a group
 * can hold such a writer's messages: a one-to-one conversation with them is not shown at all.
 */
export function shownToReader(message: string, member: string): string {
  return `${keptByReader(message, member)}
    AND ${notBlockedEitherWay(`${message}.sender_id`)}
    AND EXISTS (SELECT 1 FROM users ws WHERE ws.id = ${message}.sender_id AND ws.deleted_at IS NULL)`;
}

/** The other writer of a one-to-one conversation `c`, for the reader; none in a group. */
export const DIRECT_WRITER_JOIN = `
  LEFT JOIN users o ON NOT c.is_group
   AND o.id = CASE WHEN c.direct_low_id = $1 THEN c.direct_high_id ELSE c.direct_low_id END
`;

/**
 * The members of the group `conversation` other than the reader, by name, as a JSON array of `fields` (`gu` is
 * each writer): only those whose account is not deleted and who neither blocked the reader nor are blocked by
 * them. NULL one-to-one.
 */
export function groupMembersJson(conversation: string, fields: string): string {
  return `CASE WHEN ${conversation}.is_group THEN (
    SELECT COALESCE(json_agg(json_build_object(${fields}) ORDER BY lower(gu.username), gu.id), '[]'::json)
      FROM conversation_members gm
      JOIN users gu ON gu.id = gm.user_id AND gu.deleted_at IS NULL
     WHERE gm.conversation_id = ${conversation}.id AND gm.user_id <> $1 AND ${notBlockedEitherWay('gu.id')}
  ) END`;
}

/**
 * The entry a message (`m`) shares, as `se`, only while the reader may read it in the feed (`inFeedFor`): public or
 * shared with them, visible to moderation, not archived and outside the recycle bin, by a writer neither blocked by
 * the reader nor blocking them, and either the reader's own or by a writer who does not approve their followers or
 * approved the reader's follow. Otherwise `se` is empty and the message says the entry is no longer shared. In a
 * group, each member is shown the entry by this rule for them.
 */
const SHARED_ENTRY_JOIN = `
  LEFT JOIN entries se ON se.id = m.entry_id
   AND ${inFeedFor('se', '$1')}
   AND ${notBlockedEitherWay('se.user_id')}
   AND (se.user_id = $1
     OR NOT EXISTS (SELECT 1 FROM users aw WHERE aw.id = se.user_id AND aw.followers_by_approval)
     OR EXISTS (
       SELECT 1 FROM user_follows af
        WHERE af.follower_id = $1 AND af.followed_id = se.user_id AND af.status = 'approved'
     ))
`;

/**
 * A message's columns, its writer (`su`) and the entry it shares as `se`, from `messages m` and
 * {@link SHARED_ENTRY_JOIN}.
 */
const MESSAGE_SELECT = `
  SELECT m.id, m.conversation_id, m.sender_id, su.username AS sender_username, su.avatar_url AS sender_avatar_url,
         m.body, m.created_at,
         m.entry_id AS shared_entry_ref, se.id AS entry_id, to_char(se.date, 'YYYY-MM-DD') AS entry_date,
         se.index AS entry_index, se.title AS entry_title
    FROM messages m
    JOIN users su ON su.id = m.sender_id
    ${SHARED_ENTRY_JOIN}
`;

/**
 * A page of a conversation's messages (`$2`) shown to the reader, the newest first, before the message `$3` when
 * given.
 */
export const THREAD_PAGE_SQL = (limit: number) => `
  ${MESSAGE_SELECT}
    JOIN conversation_members me ON me.conversation_id = m.conversation_id AND me.user_id = $1
   WHERE m.conversation_id = $2 AND ($3::int IS NULL OR m.id < $3)
     AND ${shownToReader('m', 'me')}
   ORDER BY m.id DESC
   LIMIT ${limit}
`;

/**
 * The reader's conversations they may see: each one-to-one with its other writer, each group with its name, its
 * creator while still a member, its members and how many there are, and the newest message and the unread count
 * among the messages shown to the reader. A message request not accepted yet shows whether the reader sent it
 * (a declined one still shows to its sender as waiting, and no more to the writer who declined it); one sent to
 * the reader counts no unread message, and no one writes in it until it is accepted.
 */
export const CONVERSATION_SUMMARY_SQL = `
  SELECT c.id, c.last_message_at, c.is_group, c.name AS group_name,
         CASE WHEN c.request_status IN ('pending', 'declined') THEN c.requested_by_id = $1 END AS request_sent_by_me,
         o.id AS writer_id, o.username, o.avatar_url,
         lm.id AS last_id, lm.sender_id AS last_sender_id, lm.sender_username AS last_sender_username,
         lm.sender_avatar_url AS last_sender_avatar_url, lm.body AS last_body, lm.created_at AS last_created_at,
         lm.shared_entry_ref AS last_shared_entry_ref, lm.entry_id AS last_entry_id, lm.entry_date AS last_entry_date,
         lm.entry_index AS last_entry_index, lm.entry_title AS last_entry_title,
         CASE WHEN ${requestToReader('c')} THEN 0 ELSE (SELECT COUNT(*)::int FROM messages um
           WHERE um.conversation_id = c.id AND um.sender_id <> $1 AND um.id > me.last_read_message_id
             AND ${shownToReader('um', 'me')}) END AS unread_count,
         (c.is_group OR c.request_status IS NOT DISTINCT FROM 'accepted'
           OR (c.request_status IS NULL AND ${followEachOther('o.id')})) AS can_write,
         ${groupMembersJson('c', `'id', gu.id, 'username', gu.username, 'avatarUrl', gu.avatar_url`)} AS members,
         CASE WHEN c.is_group THEN (
           SELECT COUNT(*)::int FROM conversation_members cm
             JOIN users cu ON cu.id = cm.user_id AND cu.deleted_at IS NULL
            WHERE cm.conversation_id = c.id
         ) END AS member_count,
         (SELECT cm.user_id FROM conversation_members cm
            JOIN users cu ON cu.id = cm.user_id AND cu.deleted_at IS NULL
           WHERE c.is_group AND cm.conversation_id = c.id AND cm.is_creator) AS creator_id
    FROM conversation_members me
    JOIN conversations c ON c.id = me.conversation_id
    ${DIRECT_WRITER_JOIN}
    LEFT JOIN LATERAL (
      ${MESSAGE_SELECT}
       WHERE m.conversation_id = c.id AND ${shownToReader('m', 'me')}
       ORDER BY m.id DESC
       LIMIT 1
    ) lm ON true
   WHERE me.user_id = $1
     AND (c.is_group OR (o.id IS NOT NULL AND o.deleted_at IS NULL AND ${notBlockedEitherWay('o.id')}))
     AND (c.request_status = 'declined' AND c.requested_by_id <> $1) IS NOT TRUE
`;

/**
 * Unread messages, among those shown to the reader, across the conversations they are in, leaving out the message
 * requests sent to them: those wait in Requests.
 */
export const UNREAD_COUNT_SQL = `
  SELECT COUNT(*)::int AS count
    FROM conversation_members me
    JOIN conversations c ON c.id = me.conversation_id
    JOIN messages m ON m.conversation_id = me.conversation_id AND m.sender_id <> $1 AND m.id > me.last_read_message_id
   WHERE me.user_id = $1
     AND ${requestToReader('c')} IS NOT TRUE
     AND ${shownToReader('m', 'me')}
`;

/** The message `$3` in the conversation `$2`, while it is shown to the reader. */
export const KEPT_MESSAGE_SQL = `
  SELECT m.id
    FROM messages m
    JOIN conversation_members me ON me.conversation_id = m.conversation_id AND me.user_id = $1
   WHERE m.conversation_id = $2 AND m.id = $3
     AND ${shownToReader('m', 'me')}
`;

/**
 * Deletes for good the messages of the conversation `$1`, from `$2` to `$3`, that no writer in it still has: each
 * deleted them alone or deleted the conversation since. A writer whose account is deleted but not yet purged
 * still has theirs, so nothing goes before every writer let it go.
 */
export const PURGE_UNKEPT_MESSAGES_SQL = `
  DELETE FROM messages m
   WHERE m.conversation_id = $1 AND m.id BETWEEN $2 AND $3
     AND NOT EXISTS (
       SELECT 1 FROM conversation_members km
        WHERE km.conversation_id = m.conversation_id
          AND m.id > km.deleted_up_to_message_id
          AND NOT EXISTS (
            SELECT 1 FROM message_deletions kd WHERE kd.message_id = m.id AND kd.user_id = km.user_id
          )
     )
`;

/**
 * The sender's (`$1`) entry `$2` when a message may share it: theirs, public or shared with selected people,
 * visible to moderation, not archived and outside the recycle bin, so the writers they follow each other with can
 * read it in the feed; and, among the writers it would reach (`$3`), those the feed does not show it to
 * (`outsiders`): someone an entry shared with selected people was not shared with.
 */
export const SHAREABLE_ENTRY_SQL = `
  SELECT e.id, to_char(e.date, 'YYYY-MM-DD') AS date, e.index, e.title,
         (e.visibility IN ('public', 'selected') AND e.moderation_status = 'visible' AND e.is_archived = false)
           AS shareable,
         (SELECT COUNT(*)::int FROM unnest($3::int[]) AS r(id) WHERE NOT (${inFeedFor('e', 'r.id')})) AS outsiders
    FROM entries e
   WHERE e.id = $2 AND e.user_id = $1 AND e.deleted_at IS NULL
`;

/** The writers other than the sender (`$2`) in the conversation `$1` whose accounts are not deleted. */
export const OTHER_MEMBERS_SQL = `
  SELECT cm.user_id AS id
    FROM conversation_members cm
    JOIN users cu ON cu.id = cm.user_id AND cu.deleted_at IS NULL
   WHERE cm.conversation_id = $1 AND cm.user_id <> $2
`;

/**
 * Whether the reader (`$1`) may start a conversation with the writer `$2`, or, as a group's creator, add them to
 * it: they follow each other and neither blocked the other.
 */
export const CAN_WRITE_TO_SQL = `
  SELECT ${followEachOther('u.id')} AS allowed
    FROM users u
   WHERE u.id = $2 AND u.deleted_at IS NULL AND ${notBlockedEitherWay('u.id')}
`;

/** Among the writers `$2`, those the reader (`$1`) may put in a group they make: as in {@link CAN_WRITE_TO_SQL}. */
export const GROUP_CANDIDATES_SQL = `
  SELECT u.id
    FROM users u
   WHERE u.id = ANY($2::int[]) AND u.deleted_at IS NULL AND ${notBlockedEitherWay('u.id')}
     AND ${followEachOther('u.id')}
`;

/** How many writers are in the group `$1`, leaving out those whose account is deleted. */
export const GROUP_MEMBER_COUNT_SQL = `
  SELECT COUNT(*)::int AS count
    FROM conversation_members cm
    JOIN users cu ON cu.id = cm.user_id AND cu.deleted_at IS NULL
   WHERE cm.conversation_id = $1
`;

/**
 * Takes the writer `$1`, whose account is being deleted, out of every group they are in, and deletes the groups
 * no one else is left in. Their messages stay hidden in the others' groups until the account is purged with them.
 * (The outer statement still sees the memberships the inner one deletes, hence `r.user_id <> $1`.)
 */
export const LEAVE_GROUPS_SQL = `
  WITH left_groups AS (
    DELETE FROM conversation_members cm USING conversations c
     WHERE c.id = cm.conversation_id AND c.is_group AND cm.user_id = $1
    RETURNING cm.conversation_id
  )
  DELETE FROM conversations c USING left_groups l
   WHERE c.id = l.conversation_id
     AND NOT EXISTS (
       SELECT 1 FROM conversation_members r WHERE r.conversation_id = c.id AND r.user_id <> $1
     )
`;
