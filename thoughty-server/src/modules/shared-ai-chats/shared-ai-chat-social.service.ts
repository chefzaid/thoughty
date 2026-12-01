import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { Repository } from 'typeorm';
import { assertMayShare } from '@/common/entry-audience';
import { apiError } from '@/common/errors';
import { activityFor, entryChanged, notifyRealtime } from '@/common/realtime/realtime-events';
import { Entry, SharedAiChatComment, SharedAiChatLike } from '@/database/entities';
import { CommentPolicyService } from '@/modules/social/comment-policy.service';
import type { LikeStateDto } from '@/modules/social/dto';
import { excludeHiddenWriters } from '@/modules/social/public-feed-visibility';
import type { SharedAiChatCommentDeletedDto, SharedAiChatCommentDto, SharedAiChatDto } from './dto';
import { findReadableSharedChat } from './shared-ai-chat-visibility';

/** Newest comments a shared chat lists; older ones are counted in `commentTotal`. */
export const MAX_LISTED_AI_CHAT_COMMENTS = 100;

function toCommentDto(comment: SharedAiChatComment, viewerId: number, writerId: number): SharedAiChatCommentDto {
  return {
    id: comment.id,
    content: comment.content,
    createdAt: new Date(comment.createdAt).toISOString(),
    author: { id: comment.user.id, username: comment.user.username, avatarUrl: comment.user.avatarUrl },
    canDelete: comment.userId === viewerId || writerId === viewerId,
  };
}

/**
 * What readers of an entry do with the AI chat shared under it, the way they do with the entry: read it, like it and
 * comment on it, under the entry's own comment policy. Every route reads the entry's audience first
 * (`findReadableSharedChat`), and tells the writer's bell and the open threads that something changed.
 */
@Injectable()
export class SharedAiChatSocialService {
  constructor(
    @InjectRepository(Entry)
    private readonly entryRepository: Repository<Entry>,
    @InjectRepository(SharedAiChatLike)
    private readonly likeRepository: Repository<SharedAiChatLike>,
    @InjectRepository(SharedAiChatComment)
    private readonly commentRepository: Repository<SharedAiChatComment>,
    private readonly commentPolicyService: CommentPolicyService,
  ) {}

  /**
   * The read-only copy with its likes and the newest comments, none by a writer the reader muted or has a block
   * with, nor by a deleted account.
   */
  async read(userId: number, entryId: number): Promise<SharedAiChatDto> {
    const { entry, chat } = await findReadableSharedChat(this.entryRepository, entryId, userId);
    const commentQuery = excludeHiddenWriters(
      this.commentRepository
        .createQueryBuilder('c')
        .innerJoinAndSelect('c.user', 'u')
        .select(['c.id', 'c.userId', 'c.content', 'c.createdAt', 'u.id', 'u.username', 'u.avatarUrl'])
        .where('c.shared_chat_id = :chatId', { chatId: chat.id })
        .andWhere('u.deleted_at IS NULL'),
      'c.user_id',
      userId,
      { muted: true },
    );
    const [[author], likes, [comments, commentTotal], policy] = await Promise.all([
      this.entryRepository.query('SELECT id, username, avatar_url FROM users WHERE id = $1', [entry.userId]) as Promise<
        { id: number; username: string; avatar_url: string | null }[]
      >,
      this.summarizeLikes(userId, chat.id),
      commentQuery
        .orderBy('c.createdAt', 'DESC')
        .addOrderBy('c.id', 'DESC')
        .take(MAX_LISTED_AI_CHAT_COMMENTS)
        .getManyAndCount(),
      this.commentPolicyService.stateFor(userId, entry),
    ]);
    return {
      entryId,
      sharedAt: new Date(chat.sharedAt).toISOString(),
      messages: chat.messages.map(({ role, content }) => ({ role, content })),
      author: { id: Number(author.id), username: author.username, avatarUrl: author.avatar_url },
      ...likes,
      comments: comments.reverse().map((comment) => toCommentDto(comment, userId, entry.userId)),
      commentTotal,
      ...policy,
    };
  }

  /** Likes the chat or takes the like back; nobody likes their own (`400 SOCIAL_CANNOT_LIKE_OWN_AI_CHAT`). */
  async setLike(userId: number, entryId: number, like: boolean): Promise<LikeStateDto> {
    const { entry, chat } = await findReadableSharedChat(this.entryRepository, entryId, userId, { readable: like });
    if (like && entry.userId === userId) {
      throw apiError(BadRequestException, 'SOCIAL_CANNOT_LIKE_OWN_AI_CHAT');
    }
    if (like) {
      await this.likeRepository
        .createQueryBuilder()
        .insert()
        .into(SharedAiChatLike)
        .values({ sharedChatId: chat.id, userId })
        .orIgnore()
        .execute();
    } else {
      await this.likeRepository.delete({ sharedChatId: chat.id, userId });
    }
    await notifyRealtime(this.likeRepository, [entryChanged(entryId), ...activityFor(entry.userId, userId)]);
    return this.summarizeLikes(userId, chat.id);
  }

  /**
   * Comments on the chat under the entry's comment policy (`403 COMMENTS_CLOSED`, `COMMENTS_FOLLOWERS_ONLY`), unless
   * moderation keeps the reader from sharing (`403 SHARING_RESTRICTED`).
   */
  async comment(userId: number, entryId: number, content: string): Promise<SharedAiChatCommentDto> {
    const { entry, chat } = await findReadableSharedChat(this.entryRepository, entryId, userId);
    await this.commentPolicyService.assertMayComment(userId, entry);
    await assertMayShare(this.entryRepository, userId);
    const saved = await this.commentRepository.save(
      this.commentRepository.create({ sharedChatId: chat.id, userId, content }),
    );
    await notifyRealtime(this.commentRepository, [entryChanged(entryId), ...activityFor(entry.userId, userId)]);
    const comment = await this.commentRepository.findOneOrFail({ where: { id: saved.id }, relations: { user: true } });
    return toCommentDto(comment, userId, entry.userId);
  }

  /** Its writer, or the writer who shared the chat, deletes a comment; any other answers as missing. */
  async removeComment(userId: number, entryId: number, commentId: number): Promise<SharedAiChatCommentDeletedDto> {
    const comment = await this.commentRepository.findOne({
      where: { id: commentId, sharedChat: { entryId } },
      relations: { sharedChat: true },
    });
    if (!comment || (comment.userId !== userId && comment.sharedChat.userId !== userId)) {
      throw apiError(NotFoundException, 'COMMENT_NOT_FOUND');
    }
    await this.commentRepository.delete({ id: commentId });
    await notifyRealtime(this.commentRepository, [
      entryChanged(entryId),
      ...activityFor(comment.sharedChat.userId, userId),
    ]);
    return { id: commentId, deleted: true };
  }

  /** Likes by active accounts, and whether the reader's is among them. */
  private async summarizeLikes(userId: number, chatId: number): Promise<LikeStateDto> {
    const [row] = (await this.likeRepository.query(
      `SELECT COUNT(*)::int AS like_count, COALESCE(BOOL_OR(l.user_id = $2), false) AS liked
         FROM shared_ai_chat_likes l
         JOIN users u ON u.id = l.user_id AND u.deleted_at IS NULL
        WHERE l.shared_chat_id = $1`,
      [chatId, userId],
    )) as { like_count: number | string; liked: boolean }[];
    return { likeCount: Number(row?.like_count ?? 0), liked: row?.liked === true };
  }
}
