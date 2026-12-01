import { NotFoundException } from '@nestjs/common';
import type { DataSource, EntityManager } from 'typeorm';
import { apiError } from '@/common/errors';
import { notifyConversationMembers } from '@/common/realtime/realtime-events';
import { CONVERSATION_SUMMARY_SQL, PURGE_UNKEPT_MESSAGES_SQL } from './conversations.sql';
import type { ConversationSummaryDto, ConversationWriterDto, MessageDto } from './dto';

export interface SummaryRow {
  id: number;
  is_group: boolean;
  group_name: string | null;
  /** A message request not accepted yet: whether the reader sent it; null for any other conversation. */
  request_sent_by_me: boolean | null;
  writer_id: number | null;
  username: string | null;
  avatar_url: string | null;
  last_id: number | null;
  last_sender_id: number | null;
  last_sender_username: string | null;
  last_sender_avatar_url: string | null;
  last_body: string | null;
  last_created_at: Date | null;
  last_shared_entry_ref: number | null;
  last_entry_id: number | null;
  last_entry_date: string | null;
  last_entry_index: number | null;
  last_entry_title: string | null;
  unread_count: number | string;
  can_write: boolean;
  /** A group's other members the reader may see; null one-to-one. */
  members: ConversationWriterDto[] | null;
  member_count: number | null;
  creator_id: number | null;
}

export interface MessageRow {
  id: number;
  conversation_id: number;
  sender_id: number;
  sender_username: string;
  sender_avatar_url: string | null;
  body: string;
  created_at: Date;
  /** The entry the message shares, whether or not the reader may still read it. */
  shared_entry_ref: number | null;
  /** That entry while the reader may read it, with its day, number and title; null otherwise. */
  entry_id: number | null;
  entry_date: string | null;
  entry_index: number | null;
  entry_title: string | null;
}

/** One conversation the reader is in and may see; any other answers as missing. */
export async function findSummary(
  dataSource: DataSource,
  userId: number,
  conversationId: number,
  groupMemberLimit: number,
): Promise<ConversationSummaryDto> {
  const [row] = (await dataSource.query(`${CONVERSATION_SUMMARY_SQL} AND c.id = $2`, [
    userId,
    conversationId,
  ])) as SummaryRow[];
  if (!row) {
    throw apiError(NotFoundException, 'CONVERSATION_NOT_FOUND');
  }
  return toSummary(row, userId, groupMemberLimit);
}

/**
 * Holds the conversation's row until the transaction ends, so two writers deleting the same message at once
 * see each other's deletion and the second one deletes it for good, and two members added at once count each
 * other against the group's limit.
 */
export async function lockConversation(manager: EntityManager, conversationId: number): Promise<void> {
  await manager.query('SELECT id FROM conversations WHERE id = $1 FOR UPDATE', [conversationId]);
}

/**
 * Deletes the conversation for the reader alone, under its lock: every message in it so far leaves them (and is
 * read), while the other writers keep theirs, and the messages no writer has any more are deleted for good.
 */
export async function deleteForReader(
  manager: EntityManager,
  conversationId: number,
  userId: number,
): Promise<void> {
  await lockConversation(manager, conversationId);
  const [{ newest }] = (await manager.query(
    'SELECT COALESCE(MAX(id), 0)::int AS newest FROM messages WHERE conversation_id = $1',
    [conversationId],
  )) as { newest: number }[];
  await manager.query(
    `UPDATE conversation_members
        SET deleted_up_to_message_id = GREATEST(deleted_up_to_message_id, $3),
            last_read_message_id = GREATEST(last_read_message_id, $3)
      WHERE conversation_id = $1 AND user_id = $2`,
    [conversationId, userId, newest],
  );
  // The messages the reader deleted one by one are now covered by the conversation's mark
  await manager.query(
    `DELETE FROM message_deletions md USING messages m
      WHERE md.message_id = m.id AND md.user_id = $2 AND m.conversation_id = $1 AND m.id <= $3`,
    [conversationId, userId, newest],
  );
  await manager.query(PURGE_UNKEPT_MESSAGES_SQL, [conversationId, 0, newest]);
}

/**
 * Writes a message, which its sender has then read, and dates the conversation by it. Every member's browser is
 * told once the transaction commits.
 */
export async function insertMessage(
  manager: EntityManager,
  conversationId: number,
  userId: number,
  body: string,
  entryId: number | null,
): Promise<
  Pick<
    MessageRow,
    'id' | 'conversation_id' | 'sender_id' | 'sender_username' | 'sender_avatar_url' | 'body' | 'created_at'
  >
> {
  const [message] = (await manager.query(
    `WITH sent AS (
       INSERT INTO messages (conversation_id, sender_id, body, entry_id) VALUES ($1, $2, $3, $4)
       RETURNING id, conversation_id, sender_id, body, created_at
     )
     SELECT sent.*, u.username AS sender_username, u.avatar_url AS sender_avatar_url
       FROM sent JOIN users u ON u.id = sent.sender_id`,
    [conversationId, userId, body, entryId],
  )) as MessageRow[];
  await manager.query('UPDATE conversations SET last_message_at = $2 WHERE id = $1', [
    conversationId,
    message.created_at,
  ]);
  await manager.query(
    `UPDATE conversation_members SET last_read_message_id = GREATEST(last_read_message_id, $3)
      WHERE conversation_id = $1 AND user_id = $2`,
    [conversationId, userId, message.id],
  );
  await notifyConversationMembers(manager, conversationId);
  return message;
}

export function toMessage(row: MessageRow, userId: number): MessageDto {
  return {
    id: Number(row.id),
    conversationId: Number(row.conversation_id),
    senderId: Number(row.sender_id),
    sender: {
      id: Number(row.sender_id),
      username: row.sender_username,
      avatarUrl: row.sender_avatar_url,
    },
    mine: Number(row.sender_id) === userId,
    body: row.body,
    createdAt: new Date(row.created_at).toISOString(),
    entry:
      row.entry_id === null
        ? null
        : {
            id: Number(row.entry_id),
            date: row.entry_date as string,
            index: Number(row.entry_index),
            title: row.entry_title,
          },
    entryUnavailable: row.shared_entry_ref !== null && row.entry_id === null,
  };
}

function toLastMessage(row: SummaryRow, userId: number): MessageDto | null {
  if (row.last_id === null) return null;
  return toMessage(
    {
      id: row.last_id,
      conversation_id: row.id,
      sender_id: row.last_sender_id as number,
      sender_username: row.last_sender_username as string,
      sender_avatar_url: row.last_sender_avatar_url,
      body: row.last_body as string,
      created_at: row.last_created_at as Date,
      shared_entry_ref: row.last_shared_entry_ref,
      entry_id: row.last_entry_id,
      entry_date: row.last_entry_date,
      entry_index: row.last_entry_index,
      entry_title: row.last_entry_title,
    },
    userId,
  );
}

/**
 * A conversation as the reader sees it. `groupMemberLimit` is the `groupMembers` limit in effect: a group at or over
 * it (after an admin lowered it) takes no new member, and keeps the ones it has.
 */
export function toSummary(row: SummaryRow, userId: number, groupMemberLimit: number): ConversationSummaryDto {
  const creatorId = row.creator_id === null ? null : Number(row.creator_id);
  return {
    id: Number(row.id),
    writer:
      row.is_group || row.writer_id === null
        ? null
        : { id: Number(row.writer_id), username: row.username as string, avatarUrl: row.avatar_url },
    group: row.is_group
      ? {
          name: row.group_name,
          creatorId,
          isCreator: creatorId === userId,
          canAddMembers: creatorId === userId && Number(row.member_count) < groupMemberLimit,
          members: (row.members ?? []).map((member) => ({
            id: Number(member.id),
            username: member.username,
            avatarUrl: member.avatarUrl,
          })),
        }
      : null,
    request: row.request_sent_by_me === null ? null : { sentByMe: row.request_sent_by_me === true },
    lastMessage: toLastMessage(row, userId),
    unreadCount: Number(row.unread_count),
    canWrite: row.can_write === true,
  };
}
