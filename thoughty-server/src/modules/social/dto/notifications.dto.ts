import { ApiProperty } from '@nestjs/swagger';
import { REPORT_REASONS, type ReportReason } from '@/database/entities';

/**
 * What happened: a comment on your entry, a like on your entry or comment, a new follower, a request to follow
 * you waiting for your approval (Followers by approval), messages you have not read in a conversation, a
 * moderation decision about your entry or your sharing, an admin turning AI off for you or back on, a like or
 * a comment on the AI chat you shared under an entry, or an invite to write in another writer's diary.
 */
export const notificationTypes = [
  'comment',
  'entryLike',
  'commentLike',
  'follow',
  'followRequest',
  'message',
  'moderation',
  'aiAccess',
  'aiChatLike',
  'aiChatComment',
  'diaryInvite',
] as const;
export type NotificationType = (typeof notificationTypes)[number];

/**
 * The moderation decisions a writer is told of (a dismissed report is not: they never knew of it), and an admin
 * lifting their suspension or ban (`lift`), and removing the AI chat they shared under an entry (`remove_ai_chat`).
 */
export const moderationNoticeActions = [
  'request_private',
  'hide_entry',
  'remove_entry',
  'suspend',
  'ban',
  'auto_hide',
  'lift',
  'remove_ai_chat',
] as const;
export type ModerationNoticeAction = (typeof moderationNoticeActions)[number];

/** A moderation decision: what was done, for which reason, and its deadline or end; never who reported. */
export class NotificationModerationDto {
  @ApiProperty({
    enum: moderationNoticeActions,
    example: 'request_private',
    description:
      'Make the entry private by `deadline`; the entry was hidden or removed (`auto_hide`: the deadline passed with it still shared); sharing suspended until `until`; banned from sharing; sharing restored (`lift`, about no entry: entries hidden by moderation stay hidden)',
  })
  action!: ModerationNoticeAction;

  @ApiProperty({ enum: REPORT_REASONS, nullable: true, example: 'violence' })
  reason!: ReportReason | null;

  @ApiProperty({ type: String, nullable: true, example: '2026-12-02T23:59:59.000Z' })
  deadline!: string | null;

  @ApiProperty({ type: String, nullable: true, example: null })
  until!: string | null;
}

/** An admin turned AI features off for you, or back on: never who, nor why. */
export class NotificationAiAccessDto {
  @ApiProperty({ example: false, description: 'false: AI was turned off for you; true: it is back on' })
  enabled!: boolean;
}

/** A diary you are invited to write in, by its name and icon. */
export class NotificationDiaryDto {
  @ApiProperty({ example: 12 })
  id!: number;

  @ApiProperty({ example: 'Our family' })
  name!: string;

  @ApiProperty({ example: '📓' })
  icon!: string;
}

/** Who commented, liked, followed, asked to follow or wrote to you. */
export class NotificationActorDto {
  @ApiProperty({ example: 2 })
  id!: number;

  @ApiProperty({ example: 'maya' })
  username!: string;

  @ApiProperty({ type: String, nullable: true, example: null })
  avatarUrl!: string | null;
}

/** The public entry it is about: yours for a comment or a like, the one you commented on for a liked comment. */
export class NotificationEntryDto {
  @ApiProperty({ example: 42 })
  id!: number;

  @ApiProperty({ example: '2026-11-20' })
  date!: string;

  @ApiProperty({ example: 1 })
  index!: number;

  @ApiProperty({ type: String, nullable: true, example: 'Morning walk by the river' })
  title!: string | null;
}

/** The comment written or liked, by its first words. */
export class NotificationCommentDto {
  @ApiProperty({ example: 7 })
  id!: number;

  @ApiProperty({
    example: 'What a lovely morning to read about.',
    description: 'The comment\'s first 140 characters',
  })
  excerpt!: string;
}

/** The group a message notification is about: its name, or else its members' names. */
export class NotificationGroupDto {
  @ApiProperty({ type: String, nullable: true, example: 'Sunday walkers' })
  name!: string | null;

  @ApiProperty({
    type: [String],
    example: ['lena', 'maya'],
    description:
      'The other members, by name, leaving out writers blocked either way and deleted accounts, for a group without a name',
  })
  memberNames!: string[];
}

/** The conversation with unread messages, how many, and the newest one by its first words. */
export class NotificationConversationDto {
  @ApiProperty({ example: 7 })
  id!: number;

  @ApiProperty({ example: 3, description: 'Messages in it you have not read' })
  messageCount!: number;

  @ApiProperty({
    example: 'Your walk by the river made me want to go back there.',
    description: "The newest unread message's first 140 characters",
  })
  excerpt!: string;

  @ApiProperty({
    type: NotificationGroupDto,
    nullable: true,
    description: 'The group, when the messages are in one (the actor wrote the newest); null one-to-one',
  })
  group!: NotificationGroupDto | null;
}

export class NotificationDto {
  @ApiProperty({
    example: 'comment:7',
    description: 'Stable key of the notification, made of its type and what it is about',
  })
  id!: string;

  @ApiProperty({ enum: notificationTypes, example: 'comment' })
  type!: NotificationType;

  @ApiProperty({ example: '2026-11-21T08:30:00.000Z' })
  createdAt!: string;

  @ApiProperty({ example: true, description: 'Whether it came after the notifications were last opened' })
  unread!: boolean;

  @ApiProperty({ type: NotificationActorDto, nullable: true, description: 'Null for a moderation or AI access notice' })
  actor!: NotificationActorDto | null;

  @ApiProperty({
    type: NotificationEntryDto,
    nullable: true,
    description: 'Null for a new follower, a follow request, messages or an AI access notice',
  })
  entry!: NotificationEntryDto | null;

  @ApiProperty({
    type: NotificationCommentDto,
    nullable: true,
    description:
      'The comment written on your entry (`comment`) or on the AI chat you shared under it (`aiChatComment`), or ' +
      'liked (`commentLike`); null otherwise',
  })
  comment!: NotificationCommentDto | null;

  @ApiProperty({
    type: NotificationConversationDto,
    nullable: true,
    description:
      'The conversation with unread messages (`message`), one notification per conversation until it is read; null otherwise',
  })
  conversation!: NotificationConversationDto | null;

  @ApiProperty({
    type: NotificationModerationDto,
    nullable: true,
    description: 'The decision (`moderation`), about `entry` (the one reported; null once deleted); null otherwise',
  })
  moderation!: NotificationModerationDto | null;

  @ApiProperty({
    type: NotificationAiAccessDto,
    nullable: true,
    description: 'Whether AI is now off or back on for you (`aiAccess`); null otherwise',
  })
  aiAccess!: NotificationAiAccessDto | null;

  @ApiProperty({
    type: () => NotificationDiaryDto,
    nullable: true,
    description: 'The diary the actor invited you to write in (`diaryInvite`), until you accept or decline; null otherwise',
  })
  diary!: NotificationDiaryDto | null;
}

export class NotificationsResponseDto {
  @ApiProperty({ type: [NotificationDto], description: 'The 30 most recent notifications, newest first' })
  notifications!: NotificationDto[];

  @ApiProperty({ example: 3, description: 'Notifications that came after they were last opened' })
  unreadCount!: number;
}

export class UnreadNotificationsDto {
  @ApiProperty({ example: 3, description: 'Notifications that came after they were last opened' })
  unreadCount!: number;
}
