import { Controller, Get, Param, ParseIntPipe } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { AuthenticatedUser, CurrentUser } from '@/common';
import { EntryAudienceDto } from './dto';
import { EntryAudienceService } from './entry-audience.service';

@ApiTags('Entries')
@ApiBearerAuth()
@Controller('entries')
export class EntryAudienceController {
  constructor(private readonly entryAudienceService: EntryAudienceService) {}

  @Get(':id/audience')
  @ApiOperation({ summary: 'Who the current user’s entry is shared with (empty unless it is shared with selected people)' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'The writers and lists chosen, and who can read it now', type: EntryAudienceDto })
  @ApiResponse({ status: 404, description: 'ENTRY_NOT_FOUND: not the current user’s, or in the recycle bin' })
  find(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIntPipe) id: number): Promise<EntryAudienceDto> {
    return this.entryAudienceService.find(user.userId, id);
  }
}
