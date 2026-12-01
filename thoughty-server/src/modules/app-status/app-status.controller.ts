import { Body, Controller, Get, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { AuthenticatedUser, CurrentUser } from '@/common';
import { AppStatusService } from './app-status.service';
import { AnnouncementDismissedDto, AppStatusDto, DismissAnnouncementDto } from './dto';

/** The deployment's app-wide settings as a signed-in writer's app reads them: announcement, maintenance, limits. */
@ApiTags('App status')
@ApiBearerAuth()
@Controller('app-status')
export class AppStatusController {
  constructor(private readonly appStatus: AppStatusService) {}

  @Get()
  @ApiOperation({
    summary: 'The announcement, read-only maintenance and the limits in effect',
    description: 'Read through a 30-second cache on each server, so an admin’s change shows within it.',
  })
  @ApiResponse({ status: 200, description: 'The app status', type: AppStatusDto })
  status(@CurrentUser() user: AuthenticatedUser): Promise<AppStatusDto> {
    return this.appStatus.status(user.userId);
  }

  @Put('announcement/dismissal')
  @ApiOperation({
    summary: 'Dismiss the announcement shown',
    description: 'It stays dismissed for this writer, on every device, until an admin publishes a new one.',
  })
  @ApiResponse({ status: 200, description: 'Dismissed', type: AnnouncementDismissedDto })
  @ApiResponse({ status: 400, description: 'Not an announcement id (`VALIDATION_FAILED`)' })
  @ApiResponse({ status: 404, description: 'The announcement is no longer published (`ANNOUNCEMENT_NOT_FOUND`)' })
  dismiss(@CurrentUser() user: AuthenticatedUser, @Body() { id }: DismissAnnouncementDto): Promise<AnnouncementDismissedDto> {
    return this.appStatus.dismiss(user.userId, id);
  }
}
