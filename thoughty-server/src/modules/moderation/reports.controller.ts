import { Body, Controller, HttpCode, HttpStatus, Param, ParseIntPipe, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AuthenticatedUser, CurrentUser, RATE_LIMITS, throttleDefault } from '@/common';
import { RequireFeature } from '@/common/feature-flags';
import { EntryReportResponseDto, ReportEntryDto } from './dto';
import { ReportsService } from './reports.service';

@ApiTags('Moderation')
@ApiBearerAuth()
@RequireFeature('publicSharing')
@Controller('entries/:entryId')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Post('report')
  @HttpCode(HttpStatus.CREATED)
  @Throttle(throttleDefault(RATE_LIMITS.entryReport))
  @ApiOperation({
    summary: 'Report an entry shared with you (public or with selected people) to the admins',
    description:
      'One report per reader and entry. Its writer is never told who reported it. The entry text alone, with the ' +
      'reason, may go to the AI pre-check; the reporter and their note never do.',
  })
  @ApiResponse({ status: 201, description: 'The report is queued for an admin', type: EntryReportResponseDto })
  @ApiResponse({ status: 400, description: 'An unknown reason, a note over 500 characters, or your own entry (`REPORT_OWN_ENTRY`)' })
  @ApiResponse({ status: 403, description: 'Only the followers its writer approved can read this entry (`FOLLOW_APPROVAL_REQUIRED`)' })
  @ApiResponse({ status: 404, description: 'The entry is not visible to you in the feed' })
  @ApiResponse({ status: 409, description: 'You already reported this entry (`REPORT_ALREADY_SENT`)' })
  @ApiResponse({ status: 429, description: 'Too many reports in the last hour' })
  report(
    @CurrentUser() user: AuthenticatedUser,
    @Param('entryId', ParseIntPipe) entryId: number,
    @Body() dto: ReportEntryDto,
  ): Promise<EntryReportResponseDto> {
    return this.reportsService.report(user.userId, entryId, dto);
  }

  @Post('ai-chat/report')
  @HttpCode(HttpStatus.CREATED)
  @Throttle(throttleDefault(RATE_LIMITS.entryReport))
  @ApiOperation({
    summary: 'Report the AI chat another writer shared under an entry you can read',
    description:
      'One report per reader and chat, beside any report of the entry itself. Its writer is never told who reported ' +
      'it. The chat’s messages alone, with the reason, may go to the AI pre-check; the reporter and their note never do.',
  })
  @ApiResponse({ status: 201, description: 'The report is queued for an admin', type: EntryReportResponseDto })
  @ApiResponse({ status: 400, description: 'An unknown reason, a note over 500 characters, or your own chat (`REPORT_OWN_ENTRY`)' })
  @ApiResponse({ status: 403, description: 'Only the followers its writer approved can read this entry (`FOLLOW_APPROVAL_REQUIRED`)' })
  @ApiResponse({
    status: 404,
    description: 'The entry is not visible to you in the feed (`ENTRY_NOT_FOUND`), or has no shared AI chat (`AI_CHAT_NOT_SHARED`)',
  })
  @ApiResponse({ status: 409, description: 'You already reported this chat (`REPORT_ALREADY_SENT`)' })
  @ApiResponse({ status: 429, description: 'Too many reports in the last hour' })
  reportAiChat(
    @CurrentUser() user: AuthenticatedUser,
    @Param('entryId', ParseIntPipe) entryId: number,
    @Body() dto: ReportEntryDto,
  ): Promise<EntryReportResponseDto> {
    return this.reportsService.report(user.userId, entryId, dto, 'ai_chat');
  }
}
