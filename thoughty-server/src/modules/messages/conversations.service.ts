import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';
import { AppSettingsService } from '@/common/app-settings';
import { apiError } from '@/common/errors';
import {
  deleteForReader,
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
  OTHER_MEMBERS_SQL,
  PURGE_UNKEPT_MESSAGES_SQL,
  requestToReader,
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
  outsiders: number;
}

/**
 * Conversations: one-to-one between writers who follow each other, or begun as a message request (see
 * MessageRequestsService), and groups (see GroupConversationsService).
 * A one-to-one conversation stays readable when they no longer follow each other, and leaves both lists while
 * either has blocked the other or the other's account is deleted.
 */
@Injectable()
export class ConversationsService {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly appSettings: AppSettingsService,
  ) {}

  /**
   * The conversations with at least one message the reader still has, the most recent first by that message, so
   * one they deleted for themselves is left out until a new message comes. The message requests sent to the
   * reader wait in their Requests instead (see MessageRequestsService).
   */
  async list(userId: number): Promise<ConversationListDto> {
    const groupMemberLimit = await this.groupMemberLimit();
    const rows = (await this.dataSource.query(
      `${CONVERSATION_SUMMARY_SQL}
         AND ${requestToReader('c')} IS NOT TRUE
         AND lm.id IS NOT NULL
       ORDER BY lm.id DESC
       LIMIT ${CONVERSATION_LIST_LIMIT}`,
      [userId],
    )) as SummaryRow[];
    return { conversations: rows.map((row) => toSummary(row, userId, groupMemberLimit)) };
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
   * group by any member. It may share one of the sender's entries in the feed (public, or shared with selected
   * people who are every other member), which each reader is shown while they may read it in the feed.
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
    const entry =
      entryId === undefined
        ? null
        : await this.shareableEntry(userId, entryId, await this.otherMembers(conversationId, userId));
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
   * The sender's entry a message to `recipientIds` may share: one the feed shows, public or shared with selected
   * people, and shown by the feed to every recipient, so it is shared only with members who can read it
   * (`400 MESSAGE_ENTRY_NOT_SHARED` otherwise, which tells the sender alone, who chose its readers). Anyone else's,
   * or one in the recycle bin, answers as missing.
   */
  async shareableEntry(userId: number, entryId: number, recipientIds: readonly number[]): Promise<MessageEntryDto> {
    const [entry] = (await this.dataSource.query(SHAREABLE_ENTRY_SQL, [
      userId,
      entryId,
      recipientIds,
    ])) as ShareableEntryRow[];
    if (!entry) {
      throw apiError(NotFoundException, 'ENTRY_NOT_FOUND');
    }
    if (!entry.shareable) {
      throw apiError(BadRequestException, 'MESSAGE_ENTRY_NOT_PUBLIC');
    }
    if (Number(entry.outsiders) > 0) {
      throw apiError(BadRequestException, 'MESSAGE_ENTRY_NOT_SHARED');
    }
    return { id: Number(entry.id), date: entry.date, index: Number(entry.index), title: entry.title };
  }

  /** The writers a message in the conversation reaches: its members other than the sender, accounts not deleted. */
  private async otherMembers(conversationId: number, userId: number): Promise<number[]> {
    const rows = (await this.dataSource.query(OTHER_MEMBERS_SQL, [conversationId, userId])) as { id: number }[];
    return rows.map((row) => Number(row.id));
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
    await this.dataSource.transaction((manager) => deleteForReader(manager, conversationId, userId));
    return this.countUnread(userId);
  }

  /** One conversation the reader is in and may see; any other answers as missing. */
  private async summary(userId: number, conversationId: number): Promise<ConversationSummaryDto> {
    return findSummary(this.dataSource, userId, conversationId, await this.groupMemberLimit());
  }

  /** The `groupMembers` limit in effect (Admin › Limits), which a conversation's summary says. */
  private groupMemberLimit(): Promise<number> {
    return this.appSettings.limit('groupMembers');
  }
}
