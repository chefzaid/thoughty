import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseIntPipe, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AuthenticatedUser, CurrentUser } from '@/common/decorators';
import { RATE_LIMITS, throttleDefault } from '@/common/rate-limit.constants';
import { PushDevicesDto, PushSubscriptionDto } from './dto';
import { PushDevicesService } from './push-devices.service';

/** The devices the writing reminder comes to as a notification, turned on in Profile › Writing reminder, one browser at a time. */
@ApiTags('Push notifications')
@ApiBearerAuth()
@Controller('push-subscriptions')
export class PushDevicesController {
  constructor(private readonly devices: PushDevicesService) {}

  @Get()
  @ApiOperation({ summary: 'List the writer’s devices with the writing reminder on, and the key a browser subscribes with' })
  @ApiResponse({ status: 200, description: 'Whether reminders can go to devices, the VAPID public key, and the devices', type: PushDevicesDto })
  list(@CurrentUser() user: AuthenticatedUser): Promise<PushDevicesDto> {
    return this.devices.list(user.userId);
  }

  @Post()
  @HttpCode(HttpStatus.OK)
  @Throttle(throttleDefault(RATE_LIMITS.pushDeviceWrite))
  @ApiOperation({
    summary: 'Turn the writing reminder on for this device',
    description:
      'Keeps the browser’s push subscription. The reminder then comes to it as a notification on the writing reminder’s ' +
      'schedule (Profile › Writing reminder), whether or not its email is on. Sending it again refreshes its keys.',
  })
  @ApiResponse({ status: 200, description: 'The devices, this one included', type: PushDevicesDto })
  @ApiResponse({ status: 400, description: 'PUSH_SERVICE_UNSUPPORTED, PUSH_DEVICE_LIMIT_REACHED, or an invalid subscription' })
  @ApiResponse({ status: 503, description: 'PUSH_NOT_CONFIGURED: this server has no VAPID keys' })
  add(@CurrentUser() user: AuthenticatedUser, @Body() dto: PushSubscriptionDto): Promise<PushDevicesDto> {
    return this.devices.add(user.userId, dto);
  }

  @Delete(':id')
  @Throttle(throttleDefault(RATE_LIMITS.pushDeviceWrite))
  @ApiOperation({ summary: 'Turn the writing reminder off for one of the writer’s devices, which removes it' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'The devices left', type: PushDevicesDto })
  @ApiResponse({ status: 404, description: 'PUSH_DEVICE_NOT_FOUND' })
  remove(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIntPipe) id: number): Promise<PushDevicesDto> {
    return this.devices.remove(user.userId, id);
  }
}
