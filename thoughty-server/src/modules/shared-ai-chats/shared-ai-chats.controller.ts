import { Body, Controller, Delete, Get, Param, ParseIntPipe, Post, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AuthenticatedUser, CurrentUser, RATE_LIMITS, throttleDefault } from '@/common';
import { RequireFeature } from '@/common/feature-flags';
import { CreateEntryCommentDto, LikeStateDto } from '@/modules/social/dto';
import { SharedAiChatCommentDeletedDto, SharedAiChatCommentDto, SharedAiChatDto, SharedAiChatStateDto } from './dto';
import { SharedAiChatSocialService } from './shared-ai-chat-social.service';
import { SharedAiChatsService } from './shared-ai-chats.service';

const NOT_READABLE =
  'The entry is not visible to you in the feed (`ENTRY_NOT_FOUND`), or has no shared AI chat (`AI_CHAT_NOT_SHARED`)';
const TEASER = 'Only the followers its writer approved can read this entry (`FOLLOW_APPROVAL_REQUIRED`)';

/** The writer shares an entry's AI chat under the entry, updates the shared copy, or unshares it. */
@ApiTags('AI')
@ApiBearerAuth()
@RequireFeature('publicSharing')
@Controller('ai/chat/:entryId/share')
export class SharedAiChatsController {
  constructor(private readonly sharedAiChats: SharedAiChatsService) {}

  @Get()
  @ApiOperation({ summary: 'Whether the entry’s AI chat is shared under it, and whether the shared copy is up to date' })
  @ApiResponse({ status: 200, description: 'The share state', type: SharedAiChatStateDto })
  @ApiResponse({ status: 404, description: 'No such entry of yours (`ENTRY_NOT_FOUND`)' })
  state(
    @CurrentUser() user: AuthenticatedUser,
    @Param('entryId', ParseIntPipe) entryId: number,
  ): Promise<SharedAiChatStateDto> {
    return this.sharedAiChats.state(user.userId, entryId);
  }

  @Put()
  @Throttle(throttleDefault(RATE_LIMITS.socialWrite))
  @ApiOperation({
    summary: 'Share the entry’s AI chat under the entry, or replace the shared copy with the chat as it is now',
    description:
      'Readers of the entry (its audience: public, or the selected people) see a read-only copy of the messages as ' +
      'they are now; later messages show only once the chat is shared again. Likes and comments stay when the copy ' +
      'is replaced.',
  })
  @ApiResponse({ status: 200, description: 'The share state', type: SharedAiChatStateDto })
  @ApiResponse({ status: 400, description: 'The entry is private (`AI_CHAT_ENTRY_PRIVATE`)' })
  @ApiResponse({ status: 403, description: 'Moderation has paused sharing on your account (`SHARING_RESTRICTED`)' })
  @ApiResponse({
    status: 404,
    description: 'No such entry of yours (`ENTRY_NOT_FOUND`), or it has no AI chat on the server (`AI_CHAT_NOT_FOUND`)',
  })
  share(
    @CurrentUser() user: AuthenticatedUser,
    @Param('entryId', ParseIntPipe) entryId: number,
  ): Promise<SharedAiChatStateDto> {
    return this.sharedAiChats.share(user.userId, entryId);
  }

  @Delete()
  @Throttle(throttleDefault(RATE_LIMITS.socialWrite))
  @ApiOperation({ summary: 'Unshare the entry’s AI chat: its shared copy, likes and comments are removed for good' })
  @ApiResponse({ status: 200, description: 'The share state', type: SharedAiChatStateDto })
  @ApiResponse({ status: 404, description: 'No such entry of yours (`ENTRY_NOT_FOUND`)' })
  unshare(
    @CurrentUser() user: AuthenticatedUser,
    @Param('entryId', ParseIntPipe) entryId: number,
  ): Promise<SharedAiChatStateDto> {
    return this.sharedAiChats.unshare(user.userId, entryId);
  }
}

/** Readers of an entry read the AI chat shared under it, like it and comment on it. */
@ApiTags('Social')
@ApiBearerAuth()
@RequireFeature('publicSharing')
@Controller('entries/:entryId/ai-chat')
export class SharedAiChatSocialController {
  constructor(private readonly social: SharedAiChatSocialService) {}

  @Get()
  @ApiOperation({ summary: 'Read the AI chat shared under an entry you can read, with its likes and comments' })
  @ApiResponse({ status: 200, description: 'The shared copy', type: SharedAiChatDto })
  @ApiResponse({ status: 403, description: TEASER })
  @ApiResponse({ status: 404, description: NOT_READABLE })
  read(
    @CurrentUser() user: AuthenticatedUser,
    @Param('entryId', ParseIntPipe) entryId: number,
  ): Promise<SharedAiChatDto> {
    return this.social.read(user.userId, entryId);
  }

  @Put('like')
  @Throttle(throttleDefault(RATE_LIMITS.socialWrite))
  @ApiOperation({ summary: 'Like the AI chat another writer shared under their entry' })
  @ApiResponse({ status: 200, description: 'Like state and count of the chat', type: LikeStateDto })
  @ApiResponse({ status: 400, description: 'Your own chat (`SOCIAL_CANNOT_LIKE_OWN_AI_CHAT`)' })
  @ApiResponse({ status: 403, description: TEASER })
  @ApiResponse({ status: 404, description: NOT_READABLE })
  like(
    @CurrentUser() user: AuthenticatedUser,
    @Param('entryId', ParseIntPipe) entryId: number,
  ): Promise<LikeStateDto> {
    return this.social.setLike(user.userId, entryId, true);
  }

  @Delete('like')
  @Throttle(throttleDefault(RATE_LIMITS.socialWrite))
  @ApiOperation({ summary: 'Remove your like from a shared AI chat' })
  @ApiResponse({ status: 200, description: 'Like state and count of the chat', type: LikeStateDto })
  @ApiResponse({ status: 404, description: NOT_READABLE })
  unlike(
    @CurrentUser() user: AuthenticatedUser,
    @Param('entryId', ParseIntPipe) entryId: number,
  ): Promise<LikeStateDto> {
    return this.social.setLike(user.userId, entryId, false);
  }

  @Post('comments')
  @Throttle(throttleDefault(RATE_LIMITS.socialWrite))
  @ApiOperation({ summary: 'Comment on a shared AI chat, under the entry’s comment policy' })
  @ApiResponse({ status: 201, description: 'The comment', type: SharedAiChatCommentDto })
  @ApiResponse({ status: 400, description: 'An empty comment or one over 1,000 characters' })
  @ApiResponse({
    status: 403,
    description:
      'Comments are closed (`COMMENTS_CLOSED`) or for the writer’s followers (`COMMENTS_FOLLOWERS_ONLY`), sharing is ' +
      'paused on your account (`SHARING_RESTRICTED`), or ' + TEASER,
  })
  @ApiResponse({ status: 404, description: NOT_READABLE })
  comment(
    @CurrentUser() user: AuthenticatedUser,
    @Param('entryId', ParseIntPipe) entryId: number,
    @Body() dto: CreateEntryCommentDto,
  ): Promise<SharedAiChatCommentDto> {
    return this.social.comment(user.userId, entryId, dto.content);
  }

  @Delete('comments/:commentId')
  @Throttle(throttleDefault(RATE_LIMITS.socialWrite))
  @ApiOperation({ summary: 'Delete your comment on a shared AI chat, or any comment on the chat you shared' })
  @ApiResponse({ status: 200, description: 'The comment is deleted', type: SharedAiChatCommentDeletedDto })
  @ApiResponse({ status: 404, description: 'No comment of yours, or on your chat, with this id (`COMMENT_NOT_FOUND`)' })
  removeComment(
    @CurrentUser() user: AuthenticatedUser,
    @Param('entryId', ParseIntPipe) entryId: number,
    @Param('commentId', ParseIntPipe) commentId: number,
  ): Promise<SharedAiChatCommentDeletedDto> {
    return this.social.removeComment(user.userId, entryId, commentId);
  }
}
