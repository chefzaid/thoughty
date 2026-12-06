import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { CurrentUser, AuthenticatedUser } from '@/common/decorators';
import { JwtAuthGuard } from '@/modules/auth/guards';
import { ReportDeviceCalendarDto, UpdateWritersCalendarDto, WritersCalendarDto } from './dto';
import { WritersCalendarService } from './writers-calendar.service';

@ApiTags('Config')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('config/calendar')
export class WritersCalendarController {
  constructor(private readonly calendar: WritersCalendarService) {}

  @Get()
  @ApiOperation({ summary: 'The writer’s time zone and week start: chosen, reported by their device, and in use' })
  @ApiResponse({ status: 200, description: 'The writer’s choice, their device’s values and those in use', type: WritersCalendarDto })
  get(@CurrentUser() user: AuthenticatedUser): Promise<WritersCalendarDto> {
    return this.calendar.get(user.userId);
  }

  @Put()
  @ApiOperation({
    summary: 'Choose the time zone and week start, or follow the device with null',
    description:
      'A change of the zone in use moves every reminder to it, each at its own hour; a change of the week start in use ' +
      'moves weekly Life tracking values and their notes to the week holding their fourth day.',
  })
  @ApiResponse({ status: 200, description: 'Saved; the calendar as it now stands', type: WritersCalendarDto })
  @ApiResponse({ status: 400, description: 'An unknown time zone or week start (VALIDATION_FAILED)' })
  update(@CurrentUser() user: AuthenticatedUser, @Body() dto: UpdateWritersCalendarDto): Promise<WritersCalendarDto> {
    return this.calendar.update(user.userId, dto);
  }

  @Put('device')
  @ApiOperation({
    summary: 'Report the browser’s time zone and week start',
    description:
      'Kept apart from the writer’s choice and used while they have not chosen, for work done without a browser ' +
      '(reminders, the check-in’s due periods). Moves reminders and weekly values as a choice does when what is in use changes.',
  })
  @ApiResponse({ status: 200, description: 'Kept; the calendar as it now stands', type: WritersCalendarDto })
  @ApiResponse({ status: 400, description: 'An unknown time zone or week start (VALIDATION_FAILED)' })
  reportDevice(@CurrentUser() user: AuthenticatedUser, @Body() dto: ReportDeviceCalendarDto): Promise<WritersCalendarDto> {
    return this.calendar.reportDevice(user.userId, dto);
  }
}
