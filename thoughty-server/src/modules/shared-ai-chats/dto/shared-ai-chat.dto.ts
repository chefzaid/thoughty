// An entry's AI chat shared under it: the writer's view of the share, and what readers of the entry read of it.
import { ApiProperty } from '@nestjs/swagger';
import { COMMENT_POLICIES, type CommentPolicy } from '@/database/entities';
import { ChatMessageDto } from '@/modules/ai/dto/chat.dto';
import { EntryCommentAuthorDto } from '@/modules/social/dto';

/** Whether the writer shared the entry's AI chat, and how the copy readers see compares with the chat now. */
export class SharedAiChatStateDto {
  @ApiProperty({ example: 42 })
  entryId!: number;

  @ApiProperty({
    type: String,
    nullable: true,
    example: '2026-12-01T09:30:00.000Z',
    description: 'When the copy readers see was taken (shared or last updated); null when the chat is not shared',
  })
  sharedAt!: string | null;

  @ApiProperty({ example: 4, description: 'How many messages the shared copy holds; 0 when not shared' })
  messageCount!: number;

  @ApiProperty({ description: 'The shared copy holds the chat as it is now; false when not shared or the chat went on' })
  upToDate!: boolean;

  @ApiProperty({
    description: 'The entry is shared (public or with selected people), so the chat can be shared and readers see it',
  })
  entryShared!: boolean;
}

export class SharedAiChatCommentDto {
  @ApiProperty({ example: 12 })
  id!: number;

  @ApiProperty({ example: 'The second question is the one I keep asking myself.' })
  content!: string;

  @ApiProperty({ example: '2026-12-01T10:00:00.000Z' })
  createdAt!: string;

  @ApiProperty({ type: EntryCommentAuthorDto })
  author!: EntryCommentAuthorDto;

  @ApiProperty({ description: 'The current user wrote the comment or shared the chat' })
  canDelete!: boolean;
}

/** The read-only copy of an entry's AI chat its readers see, with its likes and comments. */
export class SharedAiChatDto {
  @ApiProperty({ example: 42 })
  entryId!: number;

  @ApiProperty({ example: '2026-12-01T09:30:00.000Z', description: 'When the copy was taken (shared or last updated)' })
  sharedAt!: string;

  @ApiProperty({ type: [ChatMessageDto], description: 'The messages as they were when shared, oldest first' })
  messages!: ChatMessageDto[];

  @ApiProperty({ type: EntryCommentAuthorDto, description: 'The writer who shared it (the entry’s writer)' })
  author!: EntryCommentAuthorDto;

  @ApiProperty({ example: 3, description: 'Likes by active users' })
  likeCount!: number;

  @ApiProperty({ description: 'Whether the current user likes it' })
  liked!: boolean;

  @ApiProperty({ type: [SharedAiChatCommentDto], description: 'The newest 100 comments, oldest first' })
  comments!: SharedAiChatCommentDto[];

  @ApiProperty({ example: 2, description: 'All its comments the current user may see' })
  commentTotal!: number;

  @ApiProperty({ enum: COMMENT_POLICIES, description: 'Who may comment: the entry’s own choice' })
  commentPolicy!: CommentPolicy;

  @ApiProperty({ description: 'Whether the current user may comment under that policy' })
  canComment!: boolean;
}

export class SharedAiChatCommentDeletedDto {
  @ApiProperty({ example: 12 })
  id!: number;

  @ApiProperty({ example: true })
  deleted!: boolean;
}
