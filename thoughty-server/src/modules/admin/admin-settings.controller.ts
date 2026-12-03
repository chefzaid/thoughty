import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Put, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AllowDuringMaintenance, APP_LIMIT_KEYS, AuthenticatedUser, CurrentUser, RATE_LIMITS, throttleDefault } from '@/common';
import { AdminGuard } from '@/modules/moderation/admin.guard';
import { AdminAppSettingsService } from './admin-app-settings.service';
import {
  AdminSettingNoteDto,
  AdminSettingsResponseDto,
  AppLimitParamsDto,
  PublishAnnouncementDto,
  SetAppLimitDto,
  SetMaintenanceDto,
} from './dto';

const ADMIN_ONLY = { status: 403, description: 'Only an admin can do this (`ADMIN_ONLY`)' } as const;
const SETTINGS = { status: 200, description: 'Every app-wide setting after the change', type: AdminSettingsResponseDto } as const;
const LOGGED = 'Logged with the admin, the values before and after, and the optional note; every server applies it within the cache time (30 seconds).';

/**
 * Admin › App settings: the announcement every signed-in writer sees, read-only maintenance, and the limits. Every
 * route needs an admin (`AdminGuard`); everyone else gets `403 ADMIN_ONLY`. Every route works during read-only
 * maintenance, so an admin can always turn it off.
 */
@ApiTags('Admin')
@ApiBearerAuth()
@UseGuards(AdminGuard)
@AllowDuringMaintenance()
@Controller('admin/settings')
export class AdminSettingsController {
  constructor(private readonly settings: AdminAppSettingsService) {}

  @Get()
  @ApiOperation({ summary: 'The announcement, read-only maintenance and every limit with its default and bounds (admins only)' })
  @ApiResponse({ status: 200, description: 'Every app-wide setting', type: AdminSettingsResponseDto })
  @ApiResponse(ADMIN_ONLY)
  get(): Promise<AdminSettingsResponseDto> {
    return this.settings.get();
  }

  @Put('announcement')
  @Throttle(throttleDefault(RATE_LIMITS.adminWrite))
  @ApiOperation({
    summary: 'Publish an announcement to every signed-in writer (admins only)',
    description: `Plain text in English, French and Spanish (any may be empty, not all), info or warning, with an optional end. It replaces the one before and shows again to writers who dismissed that one. ${LOGGED}`,
  })
  @ApiResponse(SETTINGS)
  @ApiResponse({ status: 400, description: 'No text in either language, text over 500 characters, or an end in the past (`VALIDATION_FAILED`)' })
  @ApiResponse(ADMIN_ONLY)
  publishAnnouncement(@CurrentUser() user: AuthenticatedUser, @Body() dto: PublishAnnouncementDto): Promise<AdminSettingsResponseDto> {
    return this.settings.publishAnnouncement(user.userId, dto);
  }

  @Post('announcement/unpublish')
  @HttpCode(HttpStatus.OK)
  @Throttle(throttleDefault(RATE_LIMITS.adminWrite))
  @ApiOperation({ summary: 'Take the announcement down (admins only)', description: LOGGED })
  @ApiResponse(SETTINGS)
  @ApiResponse(ADMIN_ONLY)
  @ApiResponse({ status: 409, description: 'No announcement is published (`ADMIN_ANNOUNCEMENT_NONE`)' })
  unpublishAnnouncement(@CurrentUser() user: AuthenticatedUser, @Body() { note }: AdminSettingNoteDto): Promise<AdminSettingsResponseDto> {
    return this.settings.unpublishAnnouncement(user.userId, note);
  }

  @Put('maintenance')
  @Throttle(throttleDefault(RATE_LIMITS.adminWrite))
  @ApiOperation({
    summary: 'Turn read-only maintenance on or off (admins only)',
    description: `While on, every write but sign-in, sign-out, token refresh, unlocking, book downloads, the Contact page and these settings answers \`503 MAINTENANCE_READ_ONLY\`, reads go on, and the worker pauses. Turning it on again changes the message. ${LOGGED}`,
  })
  @ApiResponse(SETTINGS)
  @ApiResponse({ status: 400, description: 'A message over 500 characters (`VALIDATION_FAILED`)' })
  @ApiResponse(ADMIN_ONLY)
  @ApiResponse({ status: 409, description: 'Turning it off while it is off (`ADMIN_MAINTENANCE_UNCHANGED`)' })
  setMaintenance(@CurrentUser() user: AuthenticatedUser, @Body() dto: SetMaintenanceDto): Promise<AdminSettingsResponseDto> {
    return this.settings.setMaintenance(user.userId, dto);
  }

  @Put('limits/:key')
  @Throttle(throttleDefault(RATE_LIMITS.adminWrite))
  @ApiParam({ name: 'key', enum: APP_LIMIT_KEYS })
  @ApiOperation({
    summary: 'Set a limit within its bounds (admins only)',
    description: `Applies to new actions only: lowering a limit never deletes or hides what is already there. ${LOGGED}`,
  })
  @ApiResponse(SETTINGS)
  @ApiResponse({ status: 400, description: 'No such limit (`VALIDATION_FAILED`), or a value outside its bounds (`ADMIN_LIMIT_OUT_OF_RANGE`)' })
  @ApiResponse(ADMIN_ONLY)
  setLimit(
    @CurrentUser() user: AuthenticatedUser,
    @Param() { key }: AppLimitParamsDto,
    @Body() { value, note }: SetAppLimitDto,
  ): Promise<AdminSettingsResponseDto> {
    return this.settings.setLimit(user.userId, key, value, note);
  }

  @Post('limits/:key/reset')
  @HttpCode(HttpStatus.OK)
  @Throttle(throttleDefault(RATE_LIMITS.adminWrite))
  @ApiParam({ name: 'key', enum: APP_LIMIT_KEYS })
  @ApiOperation({ summary: 'Put a limit back to its default (admins only)', description: LOGGED })
  @ApiResponse(SETTINGS)
  @ApiResponse({ status: 400, description: 'No such limit (`VALIDATION_FAILED`)' })
  @ApiResponse(ADMIN_ONLY)
  @ApiResponse({ status: 409, description: 'The limit is at its default (`ADMIN_LIMIT_NOT_OVERRIDDEN`)' })
  resetLimit(
    @CurrentUser() user: AuthenticatedUser,
    @Param() { key }: AppLimitParamsDto,
    @Body() { note }: AdminSettingNoteDto,
  ): Promise<AdminSettingsResponseDto> {
    return this.settings.resetLimit(user.userId, key, note);
  }
}
