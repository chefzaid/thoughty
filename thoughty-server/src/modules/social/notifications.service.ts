import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { Repository } from 'typeorm';
import { NotificationRead } from '@/database/entities';
import { inFeedFor } from '@/common/entry-audience';
import {
  groupMembersJson,
  requestToReader,
  shownToReader,
} from '@/modules/messages/conversations.sql';
import type { ReportReason } from '@/database/entities';
import type { ModerationNoticeAction, NotificationDto, NotificationsResponseDto, NotificationType } from './dto';

/** How many notifications the list holds, the most recent first. */
export const NOTIFICATION_LIST_LIMIT = 30;
/** How much of a comment a notification quotes. */
export const NOTIFICATION_EXCERPT_LENGTH = 140;

/**
 * What a writer is told about, read straight from where it is kept, with the reader as `$1`: comments on their
 * entries and likes on them, likes and comments on the AI chats they shared under their entries (gone with the chat
 * when it is unshared), likes on their comments, new followers, requests to follow them still waiting
 * for their approval (which become a new follower once approved, and go once declined or withdrawn), invites to
 * write in another writer's shared diary still waiting for an answer (gone once accepted or declined), and the
 * messages they have not read, one notification per conversation (one-to-one or group) dated by its newest unread
 * message, so a burst of messages is one notification and reading the conversation takes it away (as does
 * deleting those messages or the conversation for themselves, or leaving the group). In a group, the messages of
 * a writer blocked either way or muted are not counted, and the notification names the newest other writer. A
 * message request sent to the reader raises none: it waits, quietly, in Messages › Requests.
 * Only what is still there counts: a like
 * taken back, a comment removed or hidden, a follow ended or an account deleted takes its notification away. It
 * leaves out the reader's own doings, everyone they blocked or who blocked them and the writers they muted, as
 * the feed does, and anything about an entry the feed no longer shows the reader (private again, no longer shared
 * with them, archived, moderated, in the recycle bin, or by a writer blocked either way), since that is where a
 * notification leads.
 */
const ACTIVITY_CTE = `
  WITH blocked AS (
    SELECT blocked_id AS id FROM user_blocks WHERE blocker_id = $1
    UNION SELECT blocker_id FROM user_blocks WHERE blocked_id = $1
  ),
  hidden AS (
    SELECT id FROM blocked
    UNION SELECT muted_id FROM user_mutes WHERE user_id = $1
  ),
  activity AS (
    SELECT 'comment' AS type, c.created_at, c.user_id AS actor_id, c.entry_id, c.id AS comment_id,
           NULL::int AS conversation_id, NULL::int AS message_id, NULL::int AS message_count,
           NULL::int AS moderation_id, NULL::int AS admin_action_id, NULL::int AS diary_id
      FROM entry_comments c
      JOIN entries ce ON ce.id = c.entry_id
     WHERE ce.user_id = $1 AND c.hidden_at IS NULL
    UNION ALL
    SELECT 'entryLike', l.created_at, l.user_id, l.entry_id, NULL, NULL, NULL, NULL, NULL, NULL, NULL
      FROM entry_likes l
      JOIN entries le ON le.id = l.entry_id
     WHERE le.user_id = $1
    UNION ALL
    SELECT 'commentLike', cl.created_at, cl.user_id, lc.entry_id, lc.id, NULL, NULL, NULL, NULL, NULL, NULL
      FROM comment_likes cl
      JOIN entry_comments lc ON lc.id = cl.comment_id
     WHERE lc.user_id = $1
    UNION ALL
    SELECT CASE f.status WHEN 'pending' THEN 'followRequest' ELSE 'follow' END, f.created_at, f.follower_id,
           NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL
      FROM user_follows f
     WHERE f.followed_id = $1
    UNION ALL
    SELECT 'message', um.created_at, um.sender_id, NULL, NULL, um.conversation_id, um.id, um.message_count, NULL, NULL, NULL
      FROM (
        SELECT DISTINCT ON (m.conversation_id) m.conversation_id, m.id, m.sender_id, m.created_at,
               (COUNT(*) OVER (PARTITION BY m.conversation_id))::int AS message_count
          FROM conversation_members me
          JOIN conversations rc ON rc.id = me.conversation_id
          JOIN messages m ON m.conversation_id = me.conversation_id
                         AND m.sender_id <> $1
                         AND m.id > me.last_read_message_id
         WHERE me.user_id = $1
           AND ${requestToReader('rc')} IS NOT TRUE
           AND ${shownToReader('m', 'me')}
           AND m.sender_id NOT IN (SELECT id FROM hidden)
         ORDER BY m.conversation_id, m.id DESC
      ) um
    UNION ALL
    SELECT 'aiChatLike', sl.created_at, sl.user_id, sch.entry_id, NULL, NULL, NULL, NULL, NULL, NULL, NULL
      FROM shared_ai_chat_likes sl
      JOIN shared_ai_chats sch ON sch.id = sl.shared_chat_id
     WHERE sch.user_id = $1
    UNION ALL
    SELECT 'aiChatComment', sco.created_at, sco.user_id, scc.entry_id, sco.id, NULL, NULL, NULL, NULL, NULL, NULL
      FROM shared_ai_chat_comments sco
      JOIN shared_ai_chats scc ON scc.id = sco.shared_chat_id
     WHERE scc.user_id = $1
    UNION ALL
    SELECT 'moderation', ma.created_at, NULL, ma.entry_id, NULL, NULL, NULL, NULL, ma.id, NULL, NULL
      FROM moderation_actions ma
     WHERE ma.writer_id = $1 AND ma.action <> 'dismiss'
    UNION ALL
    SELECT 'aiAccess', aa.created_at, NULL, NULL, NULL, NULL, NULL, NULL, NULL, aa.id, NULL
      FROM admin_actions aa
     WHERE aa.writer_id = $1 AND aa.action IN ('ai_disable', 'ai_enable')
    UNION ALL
    SELECT 'diaryInvite', dmi.created_at, dmi.invited_by, NULL, NULL, NULL, NULL, NULL, NULL, NULL, dmi.diary_id
      FROM diary_members dmi
     WHERE dmi.user_id = $1 AND dmi.status = 'invited'
  )
`;

/**
 * The notifications found by {@link ACTIVITY_CTE}, as `a`, with who did it (`u`), the entry (`e`), the comment
 * (`c`, or `ac` on a shared AI chat), the newest unread message (`nm`) and the conversation it is in (`gc`). A message's writer deleted or blocked either way takes it away as
 * the conversation leaves the Messages page. A moderation notice (`ma`: a request to make an entry private, the entry
 * hidden or removed, a suspension or a ban, or sharing restored) has no actor and stays whatever became of the entry
 * it is about (a lift is about none); so has an AI access notice (`aa`: an admin turned AI off for the reader, or
 * back on), which says neither who nor why.
 */
const ACTIVITY_FROM = `
  FROM activity a
  LEFT JOIN users u ON u.id = a.actor_id AND u.deleted_at IS NULL
  LEFT JOIN entries e ON e.id = a.entry_id
  LEFT JOIN users eu ON eu.id = e.user_id
  LEFT JOIN entry_comments c ON c.id = a.comment_id AND a.type <> 'aiChatComment'
  LEFT JOIN shared_ai_chat_comments ac ON ac.id = a.comment_id AND a.type = 'aiChatComment'
  LEFT JOIN messages nm ON nm.id = a.message_id
  LEFT JOIN conversations gc ON gc.id = a.conversation_id
  LEFT JOIN moderation_actions ma ON ma.id = a.moderation_id
  LEFT JOIN admin_actions aa ON aa.id = a.admin_action_id
  LEFT JOIN diaries di ON di.id = a.diary_id
  LEFT JOIN notification_reads r ON r.user_id = $1
  WHERE (a.type IN ('moderation', 'aiAccess') OR (
    u.id IS NOT NULL
    AND a.actor_id <> $1
    AND a.actor_id NOT IN (SELECT id FROM hidden)
    AND (
      a.entry_id IS NULL OR (
        ${inFeedFor('e', '$1')}
        AND eu.deleted_at IS NULL
        AND e.user_id NOT IN (SELECT id FROM blocked)
      )
    )
  ))
`;

/** Whether the notification came after the reader last opened their notifications (never, without a row). */
const UNREAD_SQL = `a.created_at > COALESCE(r.read_at, '-infinity'::timestamptz)`;

interface NotificationRow {
  type: NotificationType;
  created_at: Date;
  unread: boolean;
  actor_id: number | null;
  username: string | null;
  avatar_url: string | null;
  entry_id: number | null;
  entry_date: string | null;
  entry_index: number | null;
  entry_title: string | null;
  comment_id: number | null;
  comment_excerpt: string | null;
  conversation_id: number | null;
  message_count: number | null;
  message_excerpt: string | null;
  is_group: boolean | null;
  group_name: string | null;
  group_members: { username: string }[] | null;
  moderation_id: number | null;
  moderation_action: ModerationNoticeAction | null;
  moderation_reason: ReportReason | null;
  moderation_deadline: Date | null;
  moderation_until: Date | null;
  admin_action_id: number | null;
  admin_action: 'ai_disable' | 'ai_enable' | null;
  diary_id: number | null;
  diary_name: string | null;
  diary_icon: string | null;
}

@Injectable()
export class NotificationsService {
  constructor(
    @InjectRepository(NotificationRead)
    private readonly readRepository: Repository<NotificationRead>,
  ) {}

  /** The most recent notifications, newest first, each marked new or not, and how many are new. */
  async list(userId: number): Promise<NotificationsResponseDto> {
    const [rows, unreadCount] = await Promise.all([
      this.readRepository.query(
        `${ACTIVITY_CTE}
         SELECT a.type, a.created_at, ${UNREAD_SQL} AS unread,
                a.actor_id, u.username, u.avatar_url,
                a.entry_id, to_char(e.date, 'YYYY-MM-DD') AS entry_date, e.index AS entry_index, e.title AS entry_title,
                a.comment_id, left(COALESCE(c.content, ac.content), ${NOTIFICATION_EXCERPT_LENGTH}) AS comment_excerpt,
                a.conversation_id, a.message_count, left(nm.body, ${NOTIFICATION_EXCERPT_LENGTH}) AS message_excerpt,
                gc.is_group, gc.name AS group_name, ${groupMembersJson('gc', `'username', gu.username`)} AS group_members,
                a.moderation_id, ma.action AS moderation_action, ma.reason AS moderation_reason,
                ma.deadline AS moderation_deadline, ma.until AS moderation_until,
                a.admin_action_id, aa.action AS admin_action,
                a.diary_id, di.name AS diary_name, di.icon AS diary_icon
         ${ACTIVITY_FROM}
         ORDER BY a.created_at DESC, a.type, a.actor_id DESC, a.comment_id DESC, a.entry_id DESC,
                  a.conversation_id DESC, a.moderation_id DESC, a.admin_action_id DESC, a.diary_id DESC
         LIMIT ${NOTIFICATION_LIST_LIMIT}`,
        [userId],
      ) as Promise<NotificationRow[]>,
      this.countUnread(userId),
    ]);
    return { notifications: rows.map(toNotification), unreadCount };
  }

  /** How many notifications came after the reader last opened them. */
  async countUnread(userId: number): Promise<number> {
    const [row] = (await this.readRepository.query(
      `${ACTIVITY_CTE} SELECT COUNT(*)::int AS count ${ACTIVITY_FROM} AND ${UNREAD_SQL}`,
      [userId],
    )) as { count: number | string }[];
    return Number(row?.count ?? 0);
  }

  /** The reader opened their notifications: everything until now is no longer new. */
  async markRead(userId: number): Promise<void> {
    await this.readRepository.query(
      `INSERT INTO notification_reads (user_id, read_at) VALUES ($1, CURRENT_TIMESTAMP)
       ON CONFLICT (user_id) DO UPDATE SET read_at = GREATEST(notification_reads.read_at, EXCLUDED.read_at)`,
      [userId],
    );
  }
}

/**
 * A key that stays the same for the same notification: its type and what it is about, and who for a like, a
 * follow or a request; the conversation for messages.
 */
function notificationKey(row: NotificationRow): string {
  switch (row.type) {
    case 'comment':
      return `comment:${row.comment_id}`;
    case 'follow':
      return `follow:${row.actor_id}`;
    case 'followRequest':
      return `followRequest:${row.actor_id}`;
    case 'entryLike':
      return `entryLike:${row.entry_id}:${row.actor_id}`;
    case 'message':
      return `message:${row.conversation_id}`;
    case 'moderation':
      return `moderation:${row.moderation_id}`;
    case 'aiAccess':
      return `aiAccess:${row.admin_action_id}`;
    case 'aiChatLike':
      return `aiChatLike:${row.entry_id}:${row.actor_id}`;
    case 'aiChatComment':
      return `aiChatComment:${row.comment_id}`;
    case 'diaryInvite':
      return `diaryInvite:${row.diary_id}`;
    default:
      return `commentLike:${row.comment_id}:${row.actor_id}`;
  }
}

function isoOrNull(value: Date | null): string | null {
  return value ? new Date(value).toISOString() : null;
}

function toNotification(row: NotificationRow): NotificationDto {
  return {
    id: notificationKey(row),
    type: row.type,
    createdAt: new Date(row.created_at).toISOString(),
    unread: row.unread === true,
    // A moderation or AI access notice comes from no one; everything else has the writer who did it
    actor:
      row.actor_id === null
        ? null
        : { id: Number(row.actor_id), username: row.username as string, avatarUrl: row.avatar_url },
    // Every entry and comment a notification names was joined by the query that found it
    entry:
      row.entry_id === null
        ? null
        : {
            id: Number(row.entry_id),
            date: row.entry_date as string,
            index: Number(row.entry_index),
            title: row.entry_title,
          },
    comment:
      row.comment_id === null
        ? null
        : { id: Number(row.comment_id), excerpt: row.comment_excerpt as string },
    conversation:
      row.conversation_id === null
        ? null
        : {
            id: Number(row.conversation_id),
            messageCount: Number(row.message_count),
            excerpt: row.message_excerpt as string,
            group: row.is_group
              ? {
                  name: row.group_name,
                  memberNames: (row.group_members ?? []).map((member) => member.username),
                }
              : null,
          },
    moderation: row.moderation_action
      ? {
          action: row.moderation_action,
          reason: row.moderation_reason,
          deadline: isoOrNull(row.moderation_deadline),
          until: isoOrNull(row.moderation_until),
        }
      : null,
    aiAccess: row.admin_action ? { enabled: row.admin_action === 'ai_enable' } : null,
    // Only an invite names a diary, which the query joined
    diary: row.diary_id ? { id: Number(row.diary_id), name: row.diary_name as string, icon: row.diary_icon as string } : null,
  };
}
