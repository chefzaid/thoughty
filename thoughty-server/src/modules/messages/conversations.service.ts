import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';
import { apiError } from '@/common/errors';
import {
  findSummary,
  insertMessage,
  lockConversation,
  toMessage,
  toSummary,
  type MessageRow,
  type SummaryRow,
} from './conversation-rows';
import {
  CAN_WRITE_TO_SQL,
  CONVERSATION_SUMMARY_SQL,
  KEPT_MESSAGE_SQL,
  PURGE_UNKEPT_MESSAGES_SQL,
  SHAREABLE_ENTRY_SQL,
  THREAD_PAGE_SQL,
  UNREAD_COUNT_SQL,
} from './conversations.sql';
import type {
  ConversationListDto,
  ConversationSummaryDto,
  ConversationThreadDto,
  MessageDto,
  MessageEntryDto,
  UnreadMessagesDto,
} from './dto';

/** How many conversations the list holds, the most recent first. */
export const CONVERSATION_LIST_LIMIT = 100;
/** How many messages a thread reads at once, the newest first. */
export const MESSAGE_PAGE_SIZE = 50;

interface ShareableEntryRow {
  id: number;
  date: string;
  index: number;
  title: string | null;
  shareable: boolean;
}

/**
 * Conversations: one-to-one between writers who follow each other, and groups (see GroupConversationsService).
 * A one-to-one conversation stays readable when they no longer follow each other, and leaves both lists while
 * either has blocked the other or the other's account is deleted.
 */
@Injectable()
export class ConversationsService {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  /**
   * The conversations with at least one message the reader still has, the most recent first by that message, so
   * one they deleted for themselves is left out until a new message comes.
   */
  async list(userId: number): Promise<ConversationListDto> {
    const rows = (await this.dataSource.query(
      `${CONVERSATION_SUMMARY_SQL}
         AND lm.id IS NOT NULL
       ORDER BY lm.id DESC
       LIMIT ${CONVERSATION_LIST_LIMIT}`,
      [userId],
    )) as SummaryRow[];
    return { conversations: rows.map((row) => toSummary(row, userId)) };
  }

  /** Unread messages across every conversation the reader sees. */
  async countUnread(userId: number): Promise<UnreadMessagesDto> {
    const [row] = (await this.dataSource.query(UNREAD_COUNT_SQL, [userId])) as {
      count: number | string;
    }[];
    return { unreadCount: Number(row?.count ?? 0) };
  }

  /**
   * The conversation with a writer the reader follows and who follows them, made the first time. Any other
   * writer answers as missing, so accounts cannot be probed.
   */
  async open(userId: number, writerId: number): Promise<ConversationSummaryDto> {
    if (userId === writerId) {
      throw apiError(BadRequestException, 'SOCIAL_CANNOT_MESSAGE_SELF');
    }
    const [target] = (await this.dataSource.query(CAN_WRITE_TO_SQL, [userId, writerId])) as {
      allowed: boolean;
    }[];
    if (!target?.allowed) {
      throw apiError(NotFoundException, 'USER_NOT_FOUND');
    }

    const [low, high] = userId < writerId ? [userId, writerId] : [writerId, userId];
    const conversationId = await this.dataSource.transaction(async (manager) => {
      await manager.query(
        `INSERT INTO conversations (direct_low_id, direct_high_id) VALUES ($1, $2)
         ON CONFLICT ON CONSTRAINT uq_conversations_direct DO NOTHING`,
        [low, high],
      );
      const [conversation] = (await manager.query(
        'SELECT id FROM conversations WHERE direct_low_id = $1 AND direct_high_id = $2',
        [low, high],
      )) as { id: number }[];
      await manager.query(
        `INSERT INTO conversation_members (conversation_id, user_id) VALUES ($1, $2), ($1, $3)
         ON CONFLICT DO NOTHING`,
        [conversation.id, low, high],
      );
      return conversation.id;
    });
    return this.summary(userId, conversationId);
  }

  /** A page of the conversation's messages, oldest first: the newest, or those before `before`. */
  async thread(
    userId: number,
    conversationId: number,
    before?: number,
  ): Promise<ConversationThreadDto> {
    const conversation = await this.summary(userId, conversationId);
    const rows = (await this.dataSource.query(THREAD_PAGE_SQL(MESSAGE_PAGE_SIZE + 1), [
      userId,
      conversationId,
      before ?? null,
    ])) as MessageRow[];
    const page = rows.slice(0, MESSAGE_PAGE_SIZE).reverse();
    return {
      conversation,
      messages: page.map((row) => toMessage(row, userId)),
      hasMore: rows.length > MESSAGE_PAGE_SIZE,
    };
  }

  /**
   * Sends a message, which the sender has read; one-to-one only while the two writers follow each other, in a
   * group by any member. It may share one of the sender's public entries, which each reader is shown while they
   * may read it in the feed.
   */
  async send(
    userId: number,
    conversationId: number,
    body: string,
    entryId?: number,
  ): Promise<MessageDto> {
    const conversation = await this.summary(userId, conversationId);
    if (!conversation.canWrite) {
      throw apiError(ForbiddenException, 'CONVERSATION_READ_ONLY');
    }
    const entry = entryId === undefined ? null : await this.shareableEntry(userId, entryId);
    const row = await this.dataSource.transaction((manager) =>
      insertMessage(manager, conversationId, userId, body, entry?.id ?? null),
    );
    const sent = toMessage(
      {
        ...row,
        shared_entry_ref: null,
        entry_id: null,
        entry_date: null,
        entry_index: null,
        entry_title: null,
      },
      userId,
    );
    return { ...sent, entry };
  }

  /**
   * The sender's entry a message may share: a public one the feed shows. Anyone else's, or one in the recycle
   * bin, answers as missing.
   */
  async shareableEntry(userId: number, entryId: number): Promise<MessageEntryDto> {
    const [entry] = (await this.dataSource.query(SHAREABLE_ENTRY_SQL, [
      userId,
      entryId,
    ])) as ShareableEntryRow[];
    if (!entry) {
      throw apiError(NotFoundException, 'ENTRY_NOT_FOUND');
    }
    if (!entry.shareable) {
      throw apiError(BadRequestException, 'MESSAGE_ENTRY_NOT_PUBLIC');
    }
    return { id: Number(entry.id), date: entry.date, index: Number(entry.index), title: entry.title };
  }

  /** The reader has read the conversation up to its newest message; answers what is left unread elsewhere. */
  async markRead(userId: number, conversationId: number): Promise<UnreadMessagesDto> {
    await this.summary(userId, conversationId);
    await this.dataSource.query(
      `UPDATE conversation_members
          SET last_read_message_id = GREATEST(
            last_read_message_id,
            COALESCE((SELECT MAX(id) FROM messages WHERE conversation_id = $1), 0)
          )
        WHERE conversation_id = $1 AND user_id = $2`,
      [conversationId, userId],
    );
    return this.countUnread(userId);
  }

  /**
   * Deletes a message for the reader alone, one they wrote or received; the other writer keeps it. Once no writer
   * in the conversation has it, it is deleted for good. Answers what is left unread.
   */
  async deleteMessage(
    userId: number,
    conversationId: number,
    messageId: number,
  ): Promise<UnreadMessagesDto> {
    await this.summary(userId, conversationId);
    const [message] = (await this.dataSource.query(KEPT_MESSAGE_SQL, [
      userId,
      conversationId,
      messageId,
    ])) as { id: number }[];
    if (!message) {
      throw apiError(NotFoundException, 'MESSAGE_NOT_FOUND');
    }
    await this.dataSource.transaction(async (manager) => {
      await lockConversation(manager, conversationId);
      await manager.query(
        `INSERT INTO message_deletions (message_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
        [messageId, userId],
      );
      await manager.query(PURGE_UNKEPT_MESSAGES_SQL, [conversationId, messageId, messageId]);
    });
    return this.countUnread(userId);
  }

  /**
   * Deletes the conversation for the reader alone: every message in it so far leaves their list, the thread and
   * the unread count, while the other writer keeps them. It comes back with the next message, holding only that
   * one and those after it. The messages no writer has any more are deleted for good. Answers what is left unread.
   */
  async deleteConversation(userId: number, conversationId: number): Promise<UnreadMessagesDto> {
    await this.summary(userId, conversationId);
    await this.dataSource.transaction(async (manager) => {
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
    });
    return this.countUnread(userId);
  }

  /** One conversation the reader is in and may see; any other answers as missing. */
  private summary(userId: number, conversationId: number): Promise<ConversationSummaryDto> {
    return findSummary(this.dataSource, userId, conversationId);
  }
}
