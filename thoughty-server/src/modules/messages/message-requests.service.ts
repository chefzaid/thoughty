import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';
import { AppSettingsService } from '@/common/app-settings';
import { apiError } from '@/common/errors';
import { notifyConversationMembers } from '@/common/realtime/realtime-events';
import type { MessageRequestStatus } from '@/database/entities';
import {
  deleteForReader,
  findSummary,
  insertMessage,
  toSummary,
  type SummaryRow,
} from './conversation-rows';
import { CONVERSATION_SUMMARY_SQL } from './conversations.sql';
import { CONVERSATION_LIST_LIMIT, ConversationsService } from './conversations.service';
import { REQUEST_RECEIVED, WRITE_TARGET_SQL } from './message-requests.sql';
import type { ConversationListDto, ConversationSummaryDto, MessageRequestSettingDto } from './dto';

interface WriteTargetRow {
  mutual: boolean;
  takes_request: boolean;
  conversation_id: number | null;
  request_status: MessageRequestStatus | null;
  requested_by_id: number | null;
}

/**
 * Message requests. A writer who turned them on (Profile, off by default) may get one first message from a
 * writer they do not follow each other with, who can see them in the public feed. It waits in their Requests,
 * counting no unread message and raising no notification, until they accept it (both may then write) or decline
 * it (it is deleted for them, while its sender still sees it waiting and may not write again); the sender may
 * write nothing more meanwhile. Once the two follow each other, it is an ordinary conversation (see
 * SETTLE_MESSAGE_REQUESTS_SQL).
 */
@Injectable()
export class MessageRequestsService {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly conversations: ConversationsService,
    private readonly appSettings: AppSettingsService,
  ) {}

  /** The `groupMembers` limit in effect (Admin › Limits), which a conversation's summary says. */
  private groupMemberLimit(): Promise<number> {
    return this.appSettings.limit('groupMembers');
  }

  /** The message requests waiting for the reader, the most recent first. */
  async list(userId: number): Promise<ConversationListDto> {
    const groupMemberLimit = await this.groupMemberLimit();
    const rows = (await this.dataSource.query(
      `${CONVERSATION_SUMMARY_SQL}
         AND ${REQUEST_RECEIVED}
         AND lm.id IS NOT NULL
       ORDER BY lm.id DESC
       LIMIT ${CONVERSATION_LIST_LIMIT}`,
      [userId],
    )) as SummaryRow[];
    return { conversations: rows.map((row) => toSummary(row, userId, groupMemberLimit)) };
  }

  async getSetting(userId: number): Promise<MessageRequestSettingDto> {
    const [row] = (await this.dataSource.query(
      'SELECT message_requests_enabled AS enabled FROM users WHERE id = $1',
      [userId],
    )) as { enabled: boolean }[];
    return { enabled: row?.enabled === true };
  }

  /** Turns message requests on or off; the requests already waiting stay until accepted or declined. */
  async setSetting(userId: number, enabled: boolean): Promise<MessageRequestSettingDto> {
    await this.dataSource.query('UPDATE users SET message_requests_enabled = $2 WHERE id = $1', [
      userId,
      enabled,
    ]);
    return { enabled };
  }

  /**
   * Writes to a writer: in the conversation the two have, made the first time while they follow each other, or
   * as a message request when they do not. Writing back to a writer whose request the reader has not accepted
   * accepts it. Every writer the reader may not write to answers as missing, a writer who does not take message
   * requests included, so accounts and the setting cannot be probed; a request of the reader's still waiting
   * (or declined, which its sender is not told) answers `MESSAGE_REQUEST_PENDING`.
   */
  async writeTo(
    userId: number,
    writerId: number,
    body: string,
    entryId?: number,
  ): Promise<ConversationSummaryDto> {
    if (userId === writerId) {
      throw apiError(BadRequestException, 'SOCIAL_CANNOT_MESSAGE_SELF');
    }
    const [target] = (await this.dataSource.query(WRITE_TARGET_SQL, [userId, writerId])) as WriteTargetRow[];
    if (!target) {
      throw apiError(NotFoundException, 'USER_NOT_FOUND');
    }

    let conversationId = target.conversation_id === null ? null : Number(target.conversation_id);
    if (conversationId === null && target.mutual) {
      conversationId = (await this.conversations.open(userId, writerId)).id;
    }
    if (conversationId === null) {
      if (!target.takes_request) {
        throw apiError(NotFoundException, 'USER_NOT_FOUND');
      }
      conversationId = await this.sendRequest(userId, writerId, body, entryId);
      return findSummary(this.dataSource, userId, conversationId, await this.groupMemberLimit());
    }

    if (target.request_status === 'pending' || target.request_status === 'declined') {
      if (Number(target.requested_by_id) === userId) {
        throw apiError(ConflictException, 'MESSAGE_REQUEST_PENDING');
      }
      await this.markAccepted(conversationId);
    }
    // An ordinary conversation they no longer follow each other in answers `CONVERSATION_READ_ONLY`
    await this.conversations.send(userId, conversationId, body, entryId);
    return findSummary(this.dataSource, userId, conversationId, await this.groupMemberLimit());
  }

  /** Accepts a message request sent to the reader: both writers may then write, and its message is read. */
  async accept(userId: number, conversationId: number): Promise<ConversationSummaryDto> {
    await this.receivedRequest(userId, conversationId);
    await this.markAccepted(conversationId);
    await this.conversations.markRead(userId, conversationId);
    return findSummary(this.dataSource, userId, conversationId, await this.groupMemberLimit());
  }

  /**
   * Declines a message request sent to the reader: it is deleted for them, while its sender, who is not told,
   * still sees it waiting and may not write again until the two follow each other. Answers the requests left.
   */
  async decline(userId: number, conversationId: number): Promise<ConversationListDto> {
    await this.receivedRequest(userId, conversationId);
    await this.dataSource.transaction(async (manager) => {
      await manager.query(
        `UPDATE conversations SET request_status = 'declined' WHERE id = $1 AND request_status = 'pending'`,
        [conversationId],
      );
      await deleteForReader(manager, conversationId, userId);
    });
    return this.list(userId);
  }

  /** The message request sent to the reader, waiting; any other conversation answers as missing. */
  private async receivedRequest(userId: number, conversationId: number): Promise<void> {
    const [request] = (await this.dataSource.query(
      `${CONVERSATION_SUMMARY_SQL} AND c.id = $2 AND ${REQUEST_RECEIVED}`,
      [userId, conversationId],
    )) as SummaryRow[];
    if (!request) {
      throw apiError(NotFoundException, 'MESSAGE_REQUEST_NOT_FOUND');
    }
  }

  private async markAccepted(conversationId: number): Promise<void> {
    await this.dataSource.query(
      `UPDATE conversations SET request_status = 'accepted'
        WHERE id = $1 AND request_status IN ('pending', 'declined')`,
      [conversationId],
    );
    await notifyConversationMembers(this.dataSource, conversationId);
  }

  /** Makes the request with its first message; a request made at the same moment answers `MESSAGE_REQUEST_PENDING`. */
  private async sendRequest(
    userId: number,
    writerId: number,
    body: string,
    entryId?: number,
  ): Promise<number> {
    const entry =
      entryId === undefined ? null : await this.conversations.shareableEntry(userId, entryId, [writerId]);
    const [low, high] = userId < writerId ? [userId, writerId] : [writerId, userId];
    return this.dataSource.transaction(async (manager) => {
      const [conversation] = (await manager.query(
        `INSERT INTO conversations (direct_low_id, direct_high_id, request_status, requested_by_id)
         VALUES ($1, $2, 'pending', $3)
         ON CONFLICT ON CONSTRAINT uq_conversations_direct DO NOTHING
         RETURNING id`,
        [low, high, userId],
      )) as { id: number }[];
      if (!conversation) {
        throw apiError(ConflictException, 'MESSAGE_REQUEST_PENDING');
      }
      await manager.query(
        'INSERT INTO conversation_members (conversation_id, user_id) VALUES ($1, $2), ($1, $3)',
        [conversation.id, low, high],
      );
      await insertMessage(manager, conversation.id, userId, body, entry?.id ?? null);
      return Number(conversation.id);
    });
  }
}
