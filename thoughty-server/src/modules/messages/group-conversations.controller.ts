import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AuthenticatedUser, CurrentUser, RATE_LIMITS, throttleDefault } from '@/common';
import { RequireFeature } from '@/common/feature-flags';
import { APP_LIMITS } from '@/common/app-settings/app-limits';
import { GroupConversationsService } from './group-conversations.service';
import { ConversationSummaryDto, CreateGroupDto, RenameGroupDto, UnreadMessagesDto } from './dto';

const NOT_A_MEMBER = 'No conversation of yours with this id';

@ApiTags('Messages')
@ApiBearerAuth()
@RequireFeature('publicSharing')
@Controller('conversations')
export class GroupConversationsController {
  constructor(private readonly groups: GroupConversationsService) {}

  @Post('groups')
  @Throttle(throttleDefault(RATE_LIMITS.messageWrite))
  @ApiOperation({
    summary:
      'Make a group with writers who follow you and whom you follow, sending its first message',
  })
  @ApiResponse({ status: 201, description: 'The group', type: ConversationSummaryDto })
  @ApiResponse({
    status: 400,
    description: `Fewer than 2 or more than ${APP_LIMITS.groupMembers.max - 1} other writers, the same one twice, yourself (\`SOCIAL_CANNOT_MESSAGE_SELF\`), an empty message, a name longer than 80 characters, or an entry not in the feed (\`MESSAGE_ENTRY_NOT_PUBLIC\`) or not shared with every member (\`MESSAGE_ENTRY_NOT_SHARED\`)`,
  })
  @ApiResponse({
    status: 404,
    description:
      'A writer who does not follow you, whom you do not follow or with a block either way (`USER_NOT_FOUND`), or no entry of yours with `entryId`',
  })
  @ApiResponse({
    status: 409,
    description: 'More writers, you included, than the `groupMembers` limit in effect allows (20 by default; `GROUP_FULL`)',
  })
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateGroupDto,
  ): Promise<ConversationSummaryDto> {
    return this.groups.create(user.userId, dto);
  }

  @Patch(':conversationId')
  @Throttle(throttleDefault(RATE_LIMITS.socialWrite))
  @ApiOperation({ summary: 'Rename a group you made, or take its name away' })
  @ApiResponse({ status: 200, description: 'The group', type: ConversationSummaryDto })
  @ApiResponse({
    status: 400,
    description: 'A name longer than 80 characters, or not a group (`CONVERSATION_NOT_GROUP`)',
  })
  @ApiResponse({ status: 403, description: 'Another member made it (`GROUP_CREATOR_ONLY`)' })
  @ApiResponse({ status: 404, description: NOT_A_MEMBER })
  rename(
    @CurrentUser() user: AuthenticatedUser,
    @Param('conversationId', ParseIntPipe) conversationId: number,
    @Body() { name }: RenameGroupDto,
  ): Promise<ConversationSummaryDto> {
    return this.groups.rename(user.userId, conversationId, name);
  }

  @Put(':conversationId/members/:userId')
  @Throttle(throttleDefault(RATE_LIMITS.socialWrite))
  @ApiOperation({
    summary:
      'Add a writer who follows you and whom you follow to a group you made; they get the messages from then on',
  })
  @ApiResponse({ status: 200, description: 'The group', type: ConversationSummaryDto })
  @ApiResponse({
    status: 400,
    description: 'Yourself (`SOCIAL_CANNOT_MESSAGE_SELF`), or not a group (`CONVERSATION_NOT_GROUP`)',
  })
  @ApiResponse({ status: 403, description: 'Another member made it (`GROUP_CREATOR_ONLY`)' })
  @ApiResponse({
    status: 404,
    description: `${NOT_A_MEMBER}, or a writer who does not follow you, whom you do not follow or with a block either way (\`USER_NOT_FOUND\`)`,
  })
  @ApiResponse({
    status: 409,
    description: 'The group already has as many writers as the `groupMembers` limit in effect allows (20 by default; `GROUP_FULL`)',
  })
  addMember(
    @CurrentUser() user: AuthenticatedUser,
    @Param('conversationId', ParseIntPipe) conversationId: number,
    @Param('userId', ParseIntPipe) userId: number,
  ): Promise<ConversationSummaryDto> {
    return this.groups.addMember(user.userId, conversationId, userId);
  }

  @Post(':conversationId/leave')
  @HttpCode(HttpStatus.OK)
  @Throttle(throttleDefault(RATE_LIMITS.socialWrite))
  @ApiOperation({
    summary:
      'Leave a group: it leaves your Messages, and the messages you wrote stay with the others',
  })
  @ApiResponse({
    status: 200,
    description: 'How many messages are still unread',
    type: UnreadMessagesDto,
  })
  @ApiResponse({ status: 400, description: 'Not a group (`CONVERSATION_NOT_GROUP`)' })
  @ApiResponse({ status: 404, description: NOT_A_MEMBER })
  leave(
    @CurrentUser() user: AuthenticatedUser,
    @Param('conversationId', ParseIntPipe) conversationId: number,
  ): Promise<UnreadMessagesDto> {
    return this.groups.leave(user.userId, conversationId);
  }
}
