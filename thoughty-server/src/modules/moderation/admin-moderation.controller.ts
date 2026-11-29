import { Body, Controller, Get, HttpCode, HttpStatus, Param, ParseIntPipe, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AuthenticatedUser, CurrentUser, RATE_LIMITS, throttleDefault } from '@/common';
import { AdminGuard } from './admin.guard';
import { AdminModerationService } from './admin-moderation.service';
import { ModerationCasesResponseDto, ModerationDecisionDto, ModerationDecisionResponseDto } from './dto';

/** The admins' moderation queue. Every route needs an admin (`AdminGuard`); everyone else gets `403 ADMIN_ONLY`. */
@ApiTags('Moderation')
@ApiBearerAuth()
@UseGuards(AdminGuard)
@Controller('admin/moderation')
export class AdminModerationController {
  constructor(private readonly moderationService: AdminModerationService) {}

  @Get('reports')
  @ApiOperation({
    summary: 'List the entries with open reports, most severe first (admins only)',
    description: 'Each entry with its text, its writer, the reasons given, how many readers reported it, the AI pre-check and the reporters’ notes; never who reported.',
  })
  @ApiResponse({ status: 200, description: 'The open cases', type: ModerationCasesResponseDto })
  @ApiResponse({ status: 403, description: 'Only an admin can do this (`ADMIN_ONLY`)' })
  list(): Promise<ModerationCasesResponseDto> {
    return this.moderationService.listOpen();
  }

  @Post('entries/:entryId/decision')
  @HttpCode(HttpStatus.OK)
  @Throttle(throttleDefault(RATE_LIMITS.socialWrite))
  @ApiOperation({
    summary: 'Dismiss an entry’s open reports, or uphold them with the actions chosen (admins only)',
    description: 'Every action is written to the audit log with the admin who took it. The writer is told of each upheld action in their notifications, never who reported.',
  })
  @ApiResponse({ status: 200, description: 'The reports are closed and the actions taken', type: ModerationDecisionResponseDto })
  @ApiResponse({
    status: 400,
    description: 'No action to uphold, an action to dismiss, a suspension with a ban (`MODERATION_ACTION_REQUIRED`), or a date that has passed (`MODERATION_DATE_IN_PAST`)',
  })
  @ApiResponse({ status: 403, description: 'Only an admin can do this (`ADMIN_ONLY`)' })
  @ApiResponse({ status: 404, description: 'The entry has no open report (`MODERATION_CASE_NOT_FOUND`)' })
  decide(
    @CurrentUser() user: AuthenticatedUser,
    @Param('entryId', ParseIntPipe) entryId: number,
    @Body() dto: ModerationDecisionDto,
  ): Promise<ModerationDecisionResponseDto> {
    return this.moderationService.decide(user.userId, entryId, dto);
  }
}
