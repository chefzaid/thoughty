import { Body, Controller, Get, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { AuthenticatedUser, CurrentUser } from '@/common/decorators';
import { RequireFeature } from '@/common/feature-flags';
import { LifeCheckInReminderDto, UpdateLifeCheckInReminderDto } from './dto';
import { LifeCheckInReminderService } from './life-check-in-reminder.service';

@ApiTags('Life ERP')
@ApiBearerAuth()
@RequireFeature('lifeErp')
@Controller('life/check-in/reminder')
export class LifeCheckInReminderController {
  constructor(private readonly reminders: LifeCheckInReminderService) {}

  @Get()
  @ApiOperation({ summary: 'Get the check-in reminder setting (off until turned on)' })
  @ApiResponse({ status: 200, description: 'The setting', type: LifeCheckInReminderDto })
  get(@CurrentUser() user: AuthenticatedUser): Promise<LifeCheckInReminderDto> {
    return this.reminders.get(user.userId);
  }

  @Put()
  @ApiOperation({
    summary: 'Turn the check-in reminder on or off, by email and on your devices, and choose its hour and time zone',
    description:
      'Once on, it is looked at every day at that local hour and comes only when a period of a metric the check-in asks for ' +
      'ends that day without its value, while Life tracking is on. It opens the check-in. Quiet mode leaves out how many values wait.',
  })
  @ApiResponse({ status: 200, description: 'The saved setting', type: LifeCheckInReminderDto })
  @ApiResponse({ status: 400, description: 'Invalid hour or unknown time zone (`VALIDATION_FAILED`)' })
  update(@CurrentUser() user: AuthenticatedUser, @Body() dto: UpdateLifeCheckInReminderDto): Promise<LifeCheckInReminderDto> {
    return this.reminders.update(user.userId, dto);
  }
}
