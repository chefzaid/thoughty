import type { Repository } from 'typeorm';
import type {
  CommentLike,
  EntryComment,
  EntryLike,
  MemoirAnswer,
  MemoirPhotoAnswer,
  MemoirProgram,
  MemoirSnooze,
  SavedEntry,
  TopicFollow,
  UserBlock,
  UserFollow,
  UserMute,
} from '@/database/entities';
import { collectModerationForDownload } from '@/modules/moderation/moderation-download';
import { collectSharedAiChatsForDownload } from '@/modules/shared-ai-chats/shared-ai-chats-download';
import {
  CONVERSATIONS_DOWNLOAD_SQL,
  type ConversationDownloadRow,
  exportConversations,
} from './user-data-export.helpers';

export interface MemoirDownloadRepos {
  readonly program: Repository<MemoirProgram>;
  readonly answer: Repository<MemoirAnswer>;
  readonly photoAnswer: Repository<MemoirPhotoAnswer>;
  readonly snooze: Repository<MemoirSnooze>;
}

export interface SocialDownloadRepos {
  readonly follow: Repository<UserFollow>;
  readonly topicFollow: Repository<TopicFollow>;
  readonly comment: Repository<EntryComment>;
  readonly entryLike: Repository<EntryLike>;
  readonly commentLike: Repository<CommentLike>;
  readonly savedEntry: Repository<SavedEntry>;
  readonly mute: Repository<UserMute>;
  readonly block: Repository<UserBlock>;
}

export async function collectMemoirForDownload(repos: MemoirDownloadRepos, userId: number) {
  const [program, answers, photoAnswers] = await Promise.all([
    repos.program.findOne({ where: { userId } }),
    repos.answer.find({ where: { userId }, order: { createdAt: 'ASC' } }),
    repos.photoAnswer.find({ where: { userId }, order: { createdAt: 'ASC', entryId: 'ASC' } }),
  ]);

  const snoozes = program
    ? await repos.snooze.find({ where: { programId: program.id }, order: { snoozedUntil: 'ASC' } })
    : [];

  return {
    program: program
      ? {
          diaryId: program.diaryId,
          status: program.status,
          emailEnabled: program.emailEnabled,
          deliveryWeekday: program.deliveryWeekday,
          timeZone: program.timeZone,
          themes: program.themes,
          currentQuestionId: program.currentQuestionId,
          nextDeliveryAt: program.nextDeliveryAt,
          lastEmailedAt: program.lastEmailedAt,
          startedAt: program.createdAt,
          setAside: snoozes.map(({ questionId, snoozedUntil }) => ({ questionId, snoozedUntil })),
        }
      : null,
    answers: answers.map((answer) => ({
      questionId: answer.questionId,
      entryId: answer.entryId,
      answeredAt: answer.createdAt,
    })),
    photoAnswers: photoAnswers.map((answer) => ({ entryId: answer.entryId, answeredAt: answer.createdAt })),
  };
}

export async function collectSocialForDownload(repos: SocialDownloadRepos, userId: number) {
  const order = { createdAt: 'ASC' } as const;
  const [follows, topics, comments, entryLikes, commentLikes, savedEntries, mutes, blocks, conversations, moderation, sharedAiChats] = await Promise.all([
    repos.follow.find({
      where: { followerId: userId },
      relations: { followed: true },
      order,
    }),
    repos.topicFollow.find({ where: { userId }, order }),
    repos.comment.find({ where: { userId }, order }),
    repos.entryLike.find({ where: { userId }, order }),
    repos.commentLike.find({ where: { userId }, order }),
    repos.savedEntry.find({ where: { userId }, order }),
    repos.mute.find({ where: { userId }, relations: { muted: true }, order }),
    repos.block.find({ where: { blockerId: userId }, relations: { blocked: true }, order }),
    repos.follow.query(CONVERSATIONS_DOWNLOAD_SQL, [userId]) as Promise<ConversationDownloadRow[]>,
    collectModerationForDownload(repos.follow, userId),
    collectSharedAiChatsForDownload(repos.follow, userId),
  ]);

  return {
    following: follows.filter((follow) => follow.status !== 'pending').map((follow) => ({
      userId: follow.followedId,
      username: follow.followed.username,
      followedAt: follow.createdAt,
    })),
    // Requests to follow writers who approve their followers, still waiting for them
    followRequests: follows.filter((follow) => follow.status === 'pending').map((follow) => ({
      userId: follow.followedId,
      username: follow.followed.username,
      requestedAt: follow.createdAt,
    })),
    followedTopics: topics.map((topic) => ({ tag: topic.tag, followedAt: topic.createdAt })),
    mutedWriters: mutes.map((mute) => ({
      userId: mute.mutedId,
      username: mute.muted.username,
      mutedAt: mute.createdAt,
    })),
    blockedWriters: blocks.map((block) => ({
      userId: block.blockedId,
      username: block.blocked.username,
      blockedAt: block.createdAt,
    })),
    comments: comments.map((comment) => ({
      id: comment.id,
      entryId: comment.entryId,
      content: comment.content,
      createdAt: comment.createdAt,
      // The entry's writer hid it: only they and you see it
      hiddenAt: comment.hiddenAt,
    })),
    likes: {
      entries: entryLikes.map((like) => ({ entryId: like.entryId, likedAt: like.createdAt })),
      comments: commentLikes.map((like) => ({ commentId: like.commentId, likedAt: like.createdAt })),
    },
    savedEntries: savedEntries.map((saved) => ({ entryId: saved.entryId, savedAt: saved.createdAt })),
    // Messages with other writers, both ways
    conversations: exportConversations(conversations, userId),
    // Reports about the writer's entries and moderation decisions, never who reported; and the reports they sent
    moderation,
    sharedAiChats, // The AI chats the writer shared under their entries, and their likes and comments on others'
  };
}
