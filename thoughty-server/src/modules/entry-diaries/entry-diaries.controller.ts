import { Body, Controller, HttpCode, HttpStatus, Param, ParseIntPipe, Post, Put, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { AuthenticatedUser, CurrentUser } from '@/common/decorators';
import { JwtAuthGuard } from '@/modules/auth/guards';
import { BulkEntryDiariesDto, BulkEntryDiariesResponseDto, EntryDiariesResponseDto, SetEntryDiariesDto } from './dto';
import { EntryDiariesService } from './entry-diaries.service';

const LOCKED =
  'A locked diary, or an entry whose home is locked, keeps to itself (`ENTRY_DIARIES_LOCKED`), as does a locked or sealed ' +
  'entry for a shared diary; the memoir’s diary neither takes nor lends entries (`ENTRY_DIARIES_MEMOIR`)';

/** The other diaries an entry is shown in, besides its home (ADR 0027). */
@ApiTags('Entries')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('entries')
export class EntryDiariesController {
  constructor(private readonly entryDiaries: EntryDiariesService) {}

  @Put(':id/diaries')
  @ApiOperation({
    summary: 'Show your entry in other diaries besides its home',
    description:
      'Replaces the other diaries the entry is shown in. It keeps one text, history and set of files; its home ' +
      'diary’s visibility, AI mode, lock and sharing apply wherever it shows. In a shared diary its members read it.',
  })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'The other diaries it is now shown in', type: EntryDiariesResponseDto })
  @ApiResponse({ status: 400, description: 'More than 10 other diaries (`ENTRY_DIARIES_LIMIT`)' })
  @ApiResponse({ status: 403, description: 'Another member’s entry: only its writer chooses its diaries (`SHARED_DIARY_AUTHOR_ONLY`)' })
  @ApiResponse({ status: 404, description: 'No entry of yours with this id (`ENTRY_NOT_FOUND`), or a diary neither yours nor shared with you (`DIARY_NOT_FOUND`)' })
  @ApiResponse({ status: 409, description: LOCKED })
  @ApiResponse({ status: 423, description: 'The entry is locked and the request is not unlocked' })
  async set(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: SetEntryDiariesDto,
  ): Promise<EntryDiariesResponseDto> {
    return { diaryIds: await this.entryDiaries.set(user.userId, id, dto.diaryIds) };
  }

  @Post('bulk/diaries')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Show many of your entries in one more diary, or take them out of it' })
  @ApiResponse({ status: 200, description: 'How many changed, and how many were left as they were', type: BulkEntryDiariesResponseDto })
  @ApiResponse({ status: 404, description: 'None of the entries is yours (`ENTRIES_NOT_FOUND`), or the diary is neither yours nor shared with you (`DIARY_NOT_FOUND`)' })
  @ApiResponse({ status: 409, description: LOCKED })
  bulk(@CurrentUser() user: AuthenticatedUser, @Body() dto: BulkEntryDiariesDto): Promise<BulkEntryDiariesResponseDto> {
    return this.entryDiaries.bulk(user.userId, dto);
  }
}
