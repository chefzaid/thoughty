import { Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseIntPipe, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AuthenticatedUser, CurrentUser, RATE_LIMITS, throttleDefault } from '@/common';
import { SuccessResponseDto } from '@/common/dto';
import { RequireFeature } from '@/common/feature-flags';
import { DiaryInvitesResponseDto, SharedDiaryDto } from './dto';
import { DiaryInvitesService } from './diary-invites.service';

const NO_INVITE = 'No invite to this diary is waiting for you (`SHARED_DIARY_INVITE_NOT_FOUND`)';

@ApiTags('Shared diaries')
@ApiBearerAuth()
@RequireFeature('sharedDiaries')
@Controller('diary-invites')
export class DiaryInvitesController {
  constructor(private readonly invites: DiaryInvitesService) {}

  @Get()
  @ApiOperation({ summary: 'List the invites to write in other writers’ diaries waiting for your answer' })
  @ApiResponse({ status: 200, description: 'The invites, newest first', type: DiaryInvitesResponseDto })
  list(@CurrentUser() user: AuthenticatedUser): Promise<DiaryInvitesResponseDto> {
    return this.invites.list(user.userId);
  }

  @Post(':diaryId/accept')
  @HttpCode(HttpStatus.OK)
  @Throttle(throttleDefault(RATE_LIMITS.socialWrite))
  @ApiOperation({ summary: 'Accept an invite: the diary joins your diaries, and you write in it with its members' })
  @ApiResponse({ status: 200, description: 'The diary you joined', type: SharedDiaryDto })
  @ApiResponse({ status: 404, description: NO_INVITE })
  accept(
    @CurrentUser() user: AuthenticatedUser,
    @Param('diaryId', ParseIntPipe) diaryId: number,
  ): Promise<SharedDiaryDto> {
    return this.invites.accept(user.userId, diaryId);
  }

  @Delete(':diaryId')
  @Throttle(throttleDefault(RATE_LIMITS.socialWrite))
  @ApiOperation({ summary: 'Decline an invite' })
  @ApiResponse({ status: 200, description: 'The invite is gone', type: SuccessResponseDto })
  @ApiResponse({ status: 404, description: NO_INVITE })
  decline(
    @CurrentUser() user: AuthenticatedUser,
    @Param('diaryId', ParseIntPipe) diaryId: number,
  ): Promise<SuccessResponseDto> {
    return this.invites.decline(user.userId, diaryId);
  }
}
