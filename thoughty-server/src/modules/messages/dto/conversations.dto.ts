import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsOptional, IsString, Length, Min } from 'class-validator';
import { StrictInt } from '@/common/validation';
import { GROUP_MEMBER_LIMIT, MESSAGE_MAX_LENGTH } from '@/database/entities';

export class SendMessageDto {
  @ApiProperty({
    example: 'Your walk by the river made me want to go back there.',
    minLength: 1,
    maxLength: MESSAGE_MAX_LENGTH,
  })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Length(1, MESSAGE_MAX_LENGTH)
  body!: string;

  @ApiPropertyOptional({
    description:
      'One of your public entries to share with the message, which the other writer can already read in the feed',
    minimum: 1,
    example: 42,
  })
  @IsOptional()
  @StrictInt()
  @Min(1)
  entryId?: number;
}

export class ConversationMessagesQueryDto {
  @ApiPropertyOptional({
    description: 'Only the messages sent before this one (its id), to read further back',
    minimum: 1,
    example: 120,
  })
  @IsOptional()
  @StrictInt()
  @Min(1)
  before?: number;
}

export class ConversationWriterDto {
  @ApiProperty({ example: 2 })
  id!: number;

  @ApiProperty({ example: 'maya' })
  username!: string;

  @ApiProperty({ type: String, nullable: true, example: null })
  avatarUrl!: string | null;
}

/** The public entry a message shares, by its day, its number that day and its title. */
export class MessageEntryDto {
  @ApiProperty({ example: 42 })
  id!: number;

  @ApiProperty({ example: '2026-11-20' })
  date!: string;

  @ApiProperty({ example: 1 })
  index!: number;

  @ApiProperty({ type: String, nullable: true, example: 'Morning walk by the river' })
  title!: string | null;
}

export class MessageDto {
  @ApiProperty({ example: 120 })
  id!: number;

  @ApiProperty({ example: 7 })
  conversationId!: number;

  @ApiProperty({ example: 2, description: 'Who wrote it' })
  senderId!: number;

  @ApiProperty({
    type: ConversationWriterDto,
    description: 'Who wrote it, by name: in a group, also a member who has left since',
  })
  sender!: ConversationWriterDto;

  @ApiProperty({ description: 'The current user wrote it' })
  mine!: boolean;

  @ApiProperty({ example: 'Your walk by the river made me want to go back there.' })
  body!: string;

  @ApiProperty({ example: '2026-11-28T08:30:00.000Z' })
  createdAt!: string;

  @ApiProperty({
    type: MessageEntryDto,
    nullable: true,
    description:
      'The entry the message shares (public, or shared with the current user), while they may read it in the feed; null otherwise',
  })
  entry!: MessageEntryDto | null;

  @ApiProperty({
    description:
      'The message shared an entry the current user can no longer read (made private, no longer shared with them, archived, hidden by moderation or in the recycle bin)',
  })
  entryUnavailable!: boolean;
}

/** A group conversation: its name, its creator and the other members the current user may see. */
export class ConversationGroupDto {
  @ApiProperty({
    type: String,
    nullable: true,
    example: 'Sunday walkers',
    description: "The name its creator gave it; null shows the members' names instead",
  })
  name!: string | null;

  @ApiProperty({
    type: Number,
    nullable: true,
    example: 1,
    description:
      'The writer who made the group while still in it; null once they have left or their account is deleted, when no one can add members or rename it',
  })
  creatorId!: number | null;

  @ApiProperty({ description: 'The current user made the group, so they may add members and rename it' })
  isCreator!: boolean;

  @ApiProperty({
    description: `The current user may add a member now: they made the group and it holds fewer than ${GROUP_MEMBER_LIMIT} writers`,
  })
  canAddMembers!: boolean;

  @ApiProperty({
    type: [ConversationWriterDto],
    description:
      'The other members, by name, leaving out writers the current user blocked or who blocked them and deleted accounts',
  })
  members!: ConversationWriterDto[];
}

/** A message request not accepted yet, as the current user sees it. */
export class ConversationRequestDto {
  @ApiProperty({
    description:
      'The current user sent it, and may write again once it is accepted; otherwise it was sent to them and waits in their Requests for them to accept or decline it',
  })
  sentByMe!: boolean;
}

export class ConversationSummaryDto {
  @ApiProperty({ example: 7 })
  id!: number;

  @ApiProperty({
    type: ConversationWriterDto,
    nullable: true,
    description: 'The other writer in a one-to-one conversation; null for a group',
  })
  writer!: ConversationWriterDto | null;

  @ApiProperty({
    type: ConversationGroupDto,
    nullable: true,
    description: 'The group, for a group conversation; null one-to-one',
  })
  group!: ConversationGroupDto | null;

  @ApiProperty({
    type: ConversationRequestDto,
    nullable: true,
    description:
      'A one-to-one conversation begun as a message request and not accepted yet; null for any other conversation',
  })
  request!: ConversationRequestDto | null;

  @ApiProperty({
    type: MessageDto,
    nullable: true,
    description: 'The newest message, null before the first one',
  })
  lastMessage!: MessageDto | null;

  @ApiProperty({
    example: 2,
    description: 'Messages from the other writers the current user has not read',
  })
  unreadCount!: number;

  @ApiProperty({
    description:
      'Whether the current user may write in it: one-to-one, they follow each other or it is an accepted message request (never while a request waits), otherwise it can only be read; always in a group they are in',
  })
  canWrite!: boolean;
}

export class ConversationListDto {
  @ApiProperty({
    type: [ConversationSummaryDto],
    description: 'Conversations with at least one message, the most recent first',
  })
  conversations!: ConversationSummaryDto[];
}

export class ConversationThreadDto {
  @ApiProperty({ type: ConversationSummaryDto })
  conversation!: ConversationSummaryDto;

  @ApiProperty({
    type: [MessageDto],
    description: 'The newest messages (or those before `before`), oldest first',
  })
  messages!: MessageDto[];

  @ApiProperty({
    description: 'Older messages remain: ask again with `before` set to the first one here',
  })
  hasMore!: boolean;
}

export class UnreadMessagesDto {
  @ApiProperty({ example: 3, description: 'Unread messages across every conversation' })
  unreadCount!: number;
}
