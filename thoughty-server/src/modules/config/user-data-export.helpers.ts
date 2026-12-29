import type { MessageRequestStatus, OptInEmailSetting } from '@/database/entities';
import {
  DIRECT_WRITER_JOIN,
  groupMembersJson,
  keptByReader,
  shownToReader,
} from '@/modules/messages/conversations.sql';

/** An opt-in email setting as the data download writes it, null when it was never saved. */
export function exportOptInEmail(setting: OptInEmailSetting | null) {
  return setting
    ? {
        enabled: setting.enabled,
        deliveryHour: setting.deliveryHour,
        timeZone: setting.timeZone,
        diaryId: setting.diaryId,
        nextSendAt: setting.nextSendAt,
        lastSentOn: setting.lastSentOn,
        createdAt: setting.createdAt,
        updatedAt: setting.updatedAt,
      }
    : null;
}

/**
 * Every conversation the writer is in, with every message in it that they still have, oldest first: what they
 * wrote and what was written to them. A one-to-one conversation hidden by a block is still theirs, so it is
 * included; in a group, the messages of a writer blocked either way, or whose account is deleted, are left out as
 * on the Messages page, and so are the messages they deleted for themselves, one by one or with the conversation,
 * and the groups they left. A one-to-one conversation begun as a message request says where it stands, a declined
 * one as still waiting to its sender, who is not told.
 */
export const CONVERSATIONS_DOWNLOAD_SQL = `
  SELECT c.id AS conversation_id, c.created_at AS conversation_created_at, c.is_group, c.name AS group_name,
         CASE WHEN c.request_status = 'declined' AND c.requested_by_id = $1 THEN 'pending'
              ELSE c.request_status END AS request_status,
         c.requested_by_id = $1 AS request_sent_by_me,
         me.is_creator AS created_by_me, o.id AS writer_id, o.username,
         ${groupMembersJson('c', `'userId', gu.id, 'username', gu.username`)} AS members,
         m.id AS message_id, m.sender_id, su.username AS sender_username, m.body, m.entry_id, m.created_at
    FROM conversation_members me
    JOIN conversations c ON c.id = me.conversation_id
    ${DIRECT_WRITER_JOIN}
    LEFT JOIN messages m ON m.conversation_id = c.id
     AND (CASE WHEN c.is_group THEN ${shownToReader('m', 'me')} ELSE ${keptByReader('m', 'me')} END)
    LEFT JOIN users su ON su.id = m.sender_id
   WHERE me.user_id = $1
   ORDER BY c.id, m.id
`;

export interface ConversationDownloadRow {
  conversation_id: number;
  conversation_created_at: Date;
  is_group: boolean;
  group_name: string | null;
  request_status: MessageRequestStatus | null;
  request_sent_by_me: boolean | null;
  created_by_me: boolean | null;
  writer_id: number | null;
  username: string | null;
  members: { userId: number; username: string }[] | null;
  message_id: number | null;
  sender_id: number | null;
  sender_username: string | null;
  body: string | null;
  entry_id: number | null;
  created_at: Date | null;
}

export interface ExportedConversation {
  id: number;
  /** The other writer, one-to-one; null for a group. */
  with: { userId: number; username: string } | null;
  /** The group's name, whether the writer made it, and its other members; null one-to-one. */
  group: {
    name: string | null;
    createdByMe: boolean;
    members: { userId: number; username: string }[];
  } | null;
  /** Begun as a message request: where it stands and whether the writer sent it; null for any other. */
  request: { status: MessageRequestStatus; sentByMe: boolean } | null;
  createdAt: Date;
  messages: {
    id: number;
    sentByMe: boolean;
    from: { userId: number; username: string };
    body: string;
    sharedEntryId: number | null;
    sentAt: Date;
  }[];
}

function toExportedConversation(row: ConversationDownloadRow): ExportedConversation {
  return {
    id: Number(row.conversation_id),
    with: row.is_group
      ? null
      : { userId: Number(row.writer_id), username: row.username as string },
    group: row.is_group
      ? {
          name: row.group_name,
          createdByMe: row.created_by_me === true,
          members: (row.members ?? []).map((member) => ({
            userId: Number(member.userId),
            username: member.username,
          })),
        }
      : null,
    request:
      row.request_status === null
        ? null
        : { status: row.request_status, sentByMe: row.request_sent_by_me === true },
    createdAt: row.conversation_created_at,
    messages: [],
  };
}

/** The rows of {@link CONVERSATIONS_DOWNLOAD_SQL} as one item per conversation, each with its messages. */
export function exportConversations(rows: ConversationDownloadRow[], userId: number) {
  const conversations = new Map<number, ExportedConversation>();
  for (const row of rows) {
    const id = Number(row.conversation_id);
    const conversation = conversations.get(id) ?? toExportedConversation(row);
    conversations.set(id, conversation);
    if (row.message_id !== null) {
      conversation.messages.push({
        id: Number(row.message_id),
        sentByMe: Number(row.sender_id) === userId,
        from: { userId: Number(row.sender_id), username: row.sender_username as string },
        body: row.body as string,
        sharedEntryId: row.entry_id === null ? null : Number(row.entry_id),
        sentAt: row.created_at as Date,
      });
    }
  }
  return [...conversations.values()];
}

/** A writer as the download names them: by id and name. */
const DOWNLOAD_WRITER = `json_build_object('userId', u.id, 'username', u.username)`;

/**
 * In one row, the writer `$1`'s reader lists with their members (`reader_lists`), and who each of their entries
 * shared with selected people is for (`entry_audiences`: the writers chosen one by one and the lists chosen), those
 * in the recycle bin included.
 */
export const AUDIENCES_DOWNLOAD_SQL = `
  SELECT
    (SELECT COALESCE(json_agg(json_build_object(
              'id', l.id, 'name', l.name, 'createdAt', l.created_at,
              'members', (SELECT COALESCE(json_agg(${DOWNLOAD_WRITER} ORDER BY lower(u.username), u.id), '[]'::json)
                            FROM reader_list_members m JOIN users u ON u.id = m.member_id WHERE m.list_id = l.id)
            ) ORDER BY l.id), '[]'::json)
       FROM reader_lists l WHERE l.user_id = $1) AS reader_lists,
    (SELECT COALESCE(json_agg(json_build_object(
              'entryId', e.id,
              'readers', (SELECT COALESCE(json_agg(${DOWNLOAD_WRITER} ORDER BY lower(u.username), u.id), '[]'::json)
                            FROM entry_readers er JOIN users u ON u.id = er.reader_id WHERE er.entry_id = e.id),
              'listIds', (SELECT COALESCE(json_agg(el.list_id ORDER BY el.list_id), '[]'::json)
                            FROM entry_reader_lists el WHERE el.entry_id = e.id)
            ) ORDER BY e.id), '[]'::json)
       FROM entries e WHERE e.user_id = $1 AND e.visibility = 'selected') AS entry_audiences
`;

interface DownloadWriter {
  userId: number;
  username: string;
}

export interface DownloadedAudiences {
  readerLists: { id: number; name: string; createdAt: string; members: DownloadWriter[] }[];
  /** Who each entry shared with selected people is for, by entry id. */
  byEntry: Map<number, { readers: DownloadWriter[]; listIds: number[] }>;
}

/** The writer's reader lists and the audience of each entry they shared with selected people. */
export async function collectAudiences(
  runner: { query(sql: string, parameters?: unknown[]): Promise<unknown> },
  userId: number,
): Promise<DownloadedAudiences> {
  const [row] = (await runner.query(AUDIENCES_DOWNLOAD_SQL, [userId])) as {
    reader_lists?: DownloadedAudiences['readerLists'];
    entry_audiences?: { entryId: number; readers: DownloadWriter[]; listIds: number[] }[];
  }[];
  return {
    readerLists: row?.reader_lists ?? [],
    byEntry: new Map(
      (row?.entry_audiences ?? []).map(({ entryId, readers, listIds }) => [entryId, { readers, listIds }]),
    ),
  };
}
