import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  Put,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AuthenticatedUser, CurrentUser, RATE_LIMITS, throttleDefault, ThrottleByAppLimit } from '@/common';
import { RequireFeature } from '@/common/feature-flags';
import { MessageRequestsService } from './message-requests.service';
import {
  ConversationListDto,
  ConversationSummaryDto,
  MessageRequestSettingDto,
  SendMessageDto,
} from './dto';

const NOT_A_REQUEST =
  'No message request sent to you and waiting with this id (`MESSAGE_REQUEST_NOT_FOUND`)';

/**
 * Message requests. Registered before ConversationsController, so `requests` is not read as a conversation id.
 */
@ApiTags('Messages')
@ApiBearerAuth()
@RequireFeature('publicSharing')
@Controller('conversations')
export class MessageRequestsController {
  constructor(private readonly requests: MessageRequestsService) {}

  @Get('requests')
  @Throttle(throttleDefault(RATE_LIMITS.messagesRead))
  @ApiOperation({ summary: 'List the message requests waiting for you, the most recent first' })
  @ApiResponse({
    status: 200,
    description: 'The requests, each with its message; they count no unread message',
    type: ConversationListDto,
  })
  list(@CurrentUser() user: AuthenticatedUser): Promise<ConversationListDto> {
    return this.requests.list(user.userId);
  }

  @Get('requests/setting')
  @Throttle(throttleDefault(RATE_LIMITS.messagesRead))
  @ApiOperation({ summary: 'Whether you accept message requests from writers you do not follow back' })
  @ApiResponse({ status: 200, description: 'The switch', type: MessageRequestSettingDto })
  getSetting(@CurrentUser() user: AuthenticatedUser): Promise<MessageRequestSettingDto> {
    return this.requests.getSetting(user.userId);
  }

  @Put('requests/setting')
  @Throttle(throttleDefault(RATE_LIMITS.socialWrite))
  @ApiOperation({
    summary:
      'Turn message requests on or off; the requests already waiting stay until you accept or decline them',
  })
  @ApiResponse({ status: 200, description: 'The switch as saved', type: MessageRequestSettingDto })
  @ApiResponse({ status: 400, description: '`enabled` is not a boolean' })
  setSetting(
    @CurrentUser() user: AuthenticatedUser,
    @Body() { enabled }: MessageRequestSettingDto,
  ): Promise<MessageRequestSettingDto> {
    return this.requests.setSetting(user.userId, enabled);
  }

  @Post('with/:userId/messages')
  @ThrottleByAppLimit('messageRequestsPerHour')
  @ApiOperation({
    summary:
      'Write to a writer: in your conversation while you follow each other, otherwise as a message request when they accept them',
  })
  @ApiResponse({
    status: 201,
    description: 'The conversation, with the message sent',
    type: ConversationSummaryDto,
  })
  @ApiResponse({
    status: 400,
    description:
      'The message is empty or too long, yourself (`SOCIAL_CANNOT_MESSAGE_SELF`), or an entry not in the feed (`MESSAGE_ENTRY_NOT_PUBLIC`) or not shared with this writer (`MESSAGE_ENTRY_NOT_SHARED`)',
  })
  @ApiResponse({
    status: 403,
    description:
      'Your conversation with this writer can only be read: you no longer follow each other (`CONVERSATION_READ_ONLY`)',
  })
  @ApiResponse({
    status: 404,
    description:
      'No writer you may write to: none with this id, a deleted account, a block either way, or a writer who does not follow you back and does not take message requests or share publicly (`USER_NOT_FOUND`); or no entry of yours with `entryId`',
  })
  @ApiResponse({
    status: 409,
    description:
      'Your message request to this writer is still waiting for them to accept it (`MESSAGE_REQUEST_PENDING`)',
  })
  writeTo(
    @CurrentUser() user: AuthenticatedUser,
    @Param('userId', ParseIntPipe) userId: number,
    @Body() { body, entryId }: SendMessageDto,
  ): Promise<ConversationSummaryDto> {
    return this.requests.writeTo(user.userId, userId, body, entryId);
  }

  @Post(':conversationId/accept')
  @HttpCode(HttpStatus.OK)
  @Throttle(throttleDefault(RATE_LIMITS.socialWrite))
  @ApiOperation({ summary: 'Accept a message request: both of you may then write' })
  @ApiResponse({ status: 200, description: 'The conversation', type: ConversationSummaryDto })
  @ApiResponse({ status: 404, description: NOT_A_REQUEST })
  accept(
    @CurrentUser() user: AuthenticatedUser,
    @Param('conversationId', ParseIntPipe) conversationId: number,
  ): Promise<ConversationSummaryDto> {
    return this.requests.accept(user.userId, conversationId);
  }

  @Post(':conversationId/decline')
  @HttpCode(HttpStatus.OK)
  @Throttle(throttleDefault(RATE_LIMITS.socialWrite))
  @ApiOperation({
    summary:
      'Decline a message request: it is deleted for you, and its writer, who is not told, may not write again until you follow each other',
  })
  @ApiResponse({ status: 200, description: 'The requests still waiting', type: ConversationListDto })
  @ApiResponse({ status: 404, description: NOT_A_REQUEST })
  decline(
    @CurrentUser() user: AuthenticatedUser,
    @Param('conversationId', ParseIntPipe) conversationId: number,
  ): Promise<ConversationListDto> {
    return this.requests.decline(user.userId, conversationId);
  }
}
