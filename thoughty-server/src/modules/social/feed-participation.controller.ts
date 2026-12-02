import { Body, Controller, Get, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AuthenticatedUser, CurrentUser, RATE_LIMITS, throttleDefault } from '@/common';
import { RequireFeature } from '@/common/feature-flags';
import { FeedParticipationDto, FeedParticipationStateDto } from './dto';
import { FeedParticipationService } from './feed-participation.service';

@ApiTags('Social')
@ApiBearerAuth()
@RequireFeature('publicSharing')
@Controller('feed-participation')
export class FeedParticipationController {
  constructor(private readonly feedParticipationService: FeedParticipationService) {}

  @Get()
  @ApiOperation({ summary: 'Whether the authenticated writer shares in the public feed' })
  @ApiResponse({ status: 200, description: 'The switch', type: FeedParticipationStateDto })
  get(@CurrentUser() user: AuthenticatedUser): Promise<FeedParticipationStateDto> {
    return this.feedParticipationService.get(user.userId);
  }

  @Put()
  @Throttle(throttleDefault(RATE_LIMITS.socialWrite))
  @ApiOperation({
    summary:
      'Turn Share in the public feed on or off; turning it off makes every public entry private, and turning it back on makes none public again',
  })
  @ApiResponse({ status: 200, description: 'The switch as saved', type: FeedParticipationStateDto })
  @ApiResponse({ status: 400, description: '`enabled` is not a boolean' })
  set(
    @CurrentUser() user: AuthenticatedUser,
    @Body() { enabled }: FeedParticipationDto,
  ): Promise<FeedParticipationStateDto> {
    return this.feedParticipationService.set(user.userId, enabled);
  }
}
