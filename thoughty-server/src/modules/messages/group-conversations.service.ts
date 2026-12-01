import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource, EntityManager } from 'typeorm';
import { AppSettingsService } from '@/common/app-settings';
import { apiError } from '@/common/errors';
import { notifyConversationMembers } from '@/common/realtime/realtime-events';
import { findSummary, insertMessage, lockConversation } from './conversation-rows';
import {
  CAN_WRITE_TO_SQL,
  GROUP_CANDIDATES_SQL,
  GROUP_MEMBER_COUNT_SQL,
  PURGE_UNKEPT_MESSAGES_SQL,
} from './conversations.sql';
import { ConversationsService } from './conversations.service';
import type { ConversationSummaryDto, CreateGroupDto, UnreadMessagesDto } from './dto';

/** The highest message id PostgreSQL's `integer` holds, to purge a whole conversation. */
const LAST_MESSAGE_ID = 2_147_483_647;

/**
 * Group conversations. Their creator makes them with writers who follow them and whom they follow, and alone adds
 * more such writers (up to the `groupMembers` limit in all; a group over a lowered limit keeps its members but takes
 * no new one) or renames the group; the members need not follow
 * each other, and every member may write. A member who leaves gets nothing more from the group, and the messages
 * they wrote stay with the others; once the creator has left, no one can add members or rename it. Within a
 * group, each of two members blocked either way is not shown the other's messages (see `shownToReader`).
 */
@Injectable()
export class GroupConversationsService {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly conversations: ConversationsService,
    private readonly appSettings: AppSettingsService,
  ) {}

  /** The `groupMembers` limit in effect (Admin › Limits, 20 by default), its creator included. */
  private groupMemberLimit(): Promise<number> {
    return this.appSettings.limit('groupMembers');
  }

  /** Makes a group with its first message, which every member then has; answers it as the creator sees it. */
  async create(
    userId: number,
    { memberIds, name, body, entryId }: CreateGroupDto,
  ): Promise<ConversationSummaryDto> {
    if (memberIds.includes(userId)) {
      throw apiError(BadRequestException, 'SOCIAL_CANNOT_MESSAGE_SELF');
    }
    const limit = await this.groupMemberLimit();
    if (memberIds.length + 1 > limit) {
      throw apiError(ConflictException, 'GROUP_FULL', `A group holds at most ${limit} writers, you included`);
    }
    const allowed = (await this.dataSource.query(GROUP_CANDIDATES_SQL, [userId, memberIds])) as {
      id: number;
    }[];
    // Any writer the creator may not add answers as missing, so accounts cannot be probed
    if (allowed.length !== memberIds.length) {
      throw apiError(NotFoundException, 'USER_NOT_FOUND');
    }
    const entry =
      entryId === undefined ? null : await this.conversations.shareableEntry(userId, entryId, memberIds);
    const conversationId = await this.dataSource.transaction(async (manager) => {
      const [group] = (await manager.query(
        'INSERT INTO conversations (is_group, name) VALUES (true, $1) RETURNING id',
        [name ?? null],
      )) as { id: number }[];
      await manager.query(
        `INSERT INTO conversation_members (conversation_id, user_id, is_creator)
         SELECT $1, member, member = $2 FROM unnest($3::int[]) AS member`,
        [group.id, userId, [userId, ...memberIds]],
      );
      await insertMessage(manager, group.id, userId, body, entry?.id ?? null);
      return group.id;
    });
    return findSummary(this.dataSource, userId, conversationId, await this.groupMemberLimit());
  }

  /**
   * The creator adds a writer who follows them and whom they follow, neither blocking the other. The new member
   * gets the messages sent from then on. Adding a member already in the group changes nothing.
   */
  async addMember(
    userId: number,
    conversationId: number,
    writerId: number,
  ): Promise<ConversationSummaryDto> {
    await this.requireCreator(userId, conversationId);
    if (writerId === userId) {
      throw apiError(BadRequestException, 'SOCIAL_CANNOT_MESSAGE_SELF');
    }
    const [target] = (await this.dataSource.query(CAN_WRITE_TO_SQL, [userId, writerId])) as {
      allowed: boolean;
    }[];
    if (!target?.allowed) {
      throw apiError(NotFoundException, 'USER_NOT_FOUND');
    }
    const limit = await this.groupMemberLimit();
    await this.dataSource.transaction(async (manager) => {
      await lockConversation(manager, conversationId);
      const [member] = (await manager.query(
        'SELECT 1 FROM conversation_members WHERE conversation_id = $1 AND user_id = $2',
        [conversationId, writerId],
      )) as unknown[];
      if (member) return;
      const [{ count }] = (await manager.query(GROUP_MEMBER_COUNT_SQL, [conversationId])) as {
        count: number;
      }[];
      if (Number(count) >= limit) {
        throw apiError(ConflictException, 'GROUP_FULL');
      }
      // The messages sent before they joined are not theirs: they start as read and deleted for them
      await manager.query(
        `INSERT INTO conversation_members (conversation_id, user_id, last_read_message_id, deleted_up_to_message_id)
         SELECT $1, $2, newest, newest
           FROM (SELECT COALESCE(MAX(id), 0)::int AS newest FROM messages WHERE conversation_id = $1) m`,
        [conversationId, writerId],
      );
      await notifyConversationMembers(manager, conversationId);
    });
    return findSummary(this.dataSource, userId, conversationId, await this.groupMemberLimit());
  }

  /** The creator names the group, or takes its name away (null) so its members' names show. */
  async rename(
    userId: number,
    conversationId: number,
    name: string | null,
  ): Promise<ConversationSummaryDto> {
    await this.requireCreator(userId, conversationId);
    await this.dataSource.query('UPDATE conversations SET name = $2 WHERE id = $1', [
      conversationId,
      name,
    ]);
    await notifyConversationMembers(this.dataSource, conversationId);
    return findSummary(this.dataSource, userId, conversationId, await this.groupMemberLimit());
  }

  /**
   * The reader leaves the group: it leaves their Messages, and they get nothing more from it, while the messages
   * they wrote stay with the others. A group no one is left in is deleted, and the messages no member still has
   * are deleted for good. Answers what is left unread.
   */
  async leave(userId: number, conversationId: number): Promise<UnreadMessagesDto> {
    const conversation = await findSummary(this.dataSource, userId, conversationId, await this.groupMemberLimit());
    if (!conversation.group) {
      throw apiError(BadRequestException, 'CONVERSATION_NOT_GROUP');
    }
    await this.dataSource.transaction(async (manager) => {
      await lockConversation(manager, conversationId);
      await manager.query(
        `DELETE FROM message_deletions md USING messages m
          WHERE md.message_id = m.id AND md.user_id = $2 AND m.conversation_id = $1`,
        [conversationId, userId],
      );
      await manager.query(
        'DELETE FROM conversation_members WHERE conversation_id = $1 AND user_id = $2',
        [conversationId, userId],
      );
      await removeIfEmpty(manager, conversationId);
      // The members left, and the leaver's other browsers
      await notifyConversationMembers(manager, conversationId, [userId]);
    });
    return this.conversations.countUnread(userId);
  }

  /** The group the reader made and is still in; a one-to-one conversation or another member's group is refused. */
  private async requireCreator(userId: number, conversationId: number): Promise<void> {
    const { group } = await findSummary(this.dataSource, userId, conversationId, await this.groupMemberLimit());
    if (!group) {
      throw apiError(BadRequestException, 'CONVERSATION_NOT_GROUP');
    }
    if (!group.isCreator) {
      throw apiError(ForbiddenException, 'GROUP_CREATOR_ONLY');
    }
  }
}

/** Deletes the group once no member is left, or else the messages no member still has. */
async function removeIfEmpty(manager: EntityManager, conversationId: number): Promise<void> {
  const [remaining] = (await manager.query(
    'SELECT 1 FROM conversation_members WHERE conversation_id = $1 LIMIT 1',
    [conversationId],
  )) as unknown[];
  if (!remaining) {
    await manager.query('DELETE FROM conversations WHERE id = $1', [conversationId]);
    return;
  }
  await manager.query(PURGE_UNKEPT_MESSAGES_SQL, [conversationId, 0, LAST_MESSAGE_ID]);
}
