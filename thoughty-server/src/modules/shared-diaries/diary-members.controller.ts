import { Controller, Delete, Get, Param, ParseIntPipe, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AuthenticatedUser, CurrentUser, RATE_LIMITS, throttleDefault } from '@/common';
import { SuccessResponseDto } from '@/common/dto';
import { RequireFeature } from '@/common/feature-flags';
import { SHARED_DIARY_MEMBER_LIMIT } from '@/database/entities';
import { DiaryMembersResponseDto, SharedDiaryDto } from './dto';
import { DiaryMembersService } from './diary-members.service';

const NOT_YOURS = 'No diary of yours, or shared with you, with this id (`DIARY_NOT_FOUND`)';
const OWNER_ONLY = 'You write in this diary as a co-writer: only its owner does this (`SHARED_DIARY_OWNER_ONLY`)';

@ApiTags('Shared diaries')
@ApiBearerAuth()
@RequireFeature('sharedDiaries')
@Controller('diaries')
export class DiaryMembersController {
  constructor(private readonly members: DiaryMembersService) {}

  @Get('shared')
  @ApiOperation({ summary: 'List the diaries other writers shared with you, which you write in as a co-writer' })
  @ApiResponse({ status: 200, description: 'The diaries, in the order you joined them', type: [SharedDiaryDto] })
  sharedWithMe(@CurrentUser() user: AuthenticatedUser): Promise<SharedDiaryDto[]> {
    return this.members.sharedWithMe(user.userId);
  }

  @Get(':diaryId/members')
  @ApiOperation({ summary: 'List the writers of a diary you own or write in, and the pending invites' })
  @ApiResponse({ status: 200, description: 'The members', type: DiaryMembersResponseDto })
  @ApiResponse({ status: 404, description: NOT_YOURS })
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Param('diaryId', ParseIntPipe) diaryId: number,
  ): Promise<DiaryMembersResponseDto> {
    return this.members.list(user.userId, diaryId);
  }

  @Put(':diaryId/members/:userId')
  @Throttle(throttleDefault(RATE_LIMITS.diaryInvite))
  @ApiOperation({
    summary: 'Invite a writer who follows you and whom you follow to write in your diary; they accept or decline',
  })
  @ApiResponse({ status: 200, description: 'The members, the invite included', type: DiaryMembersResponseDto })
  @ApiResponse({ status: 403, description: OWNER_ONLY })
  @ApiResponse({
    status: 404,
    description: `${NOT_YOURS}, or a writer who does not follow you, whom you do not follow or with a block either way (\`USER_NOT_FOUND\`)`,
  })
  @ApiResponse({
    status: 409,
    description: `Your default diary, a locked diary or your memoir's (\`SHARED_DIARY_NOT_SHAREABLE\`), a writer already in it or invited, or yourself (\`SHARED_DIARY_ALREADY_MEMBER\`), or ${SHARED_DIARY_MEMBER_LIMIT} writers already, invites included (\`SHARED_DIARY_FULL\`)`,
  })
  invite(
    @CurrentUser() user: AuthenticatedUser,
    @Param('diaryId', ParseIntPipe) diaryId: number,
    @Param('userId', ParseIntPipe) userId: number,
  ): Promise<DiaryMembersResponseDto> {
    return this.members.invite(user.userId, diaryId, userId);
  }

  @Delete(':diaryId/members/:userId')
  @Throttle(throttleDefault(RATE_LIMITS.socialWrite))
  @ApiOperation({
    summary: 'Cancel an invite to your diary, or remove a co-writer: the entries they wrote stay in it, as yours',
  })
  @ApiResponse({ status: 200, description: 'The members left', type: DiaryMembersResponseDto })
  @ApiResponse({ status: 400, description: 'Yourself: the owner stays in their diary' })
  @ApiResponse({ status: 403, description: OWNER_ONLY })
  @ApiResponse({ status: 404, description: `${NOT_YOURS}, or no such member or invite (\`USER_NOT_FOUND\`)` })
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('diaryId', ParseIntPipe) diaryId: number,
    @Param('userId', ParseIntPipe) userId: number,
  ): Promise<DiaryMembersResponseDto> {
    return this.members.remove(user.userId, diaryId, userId);
  }

  @Delete(':diaryId/membership')
  @Throttle(throttleDefault(RATE_LIMITS.socialWrite))
  @ApiOperation({
    summary: 'Leave a diary shared with you: the entries you wrote in it stay there, as its owner’s',
  })
  @ApiResponse({ status: 200, description: 'You left the diary', type: SuccessResponseDto })
  @ApiResponse({ status: 400, description: 'Your own diary: the owner stays in it' })
  @ApiResponse({ status: 404, description: 'You are not in this diary (`DIARY_NOT_FOUND`)' })
  leave(
    @CurrentUser() user: AuthenticatedUser,
    @Param('diaryId', ParseIntPipe) diaryId: number,
  ): Promise<SuccessResponseDto> {
    return this.members.leave(user.userId, diaryId);
  }
}
