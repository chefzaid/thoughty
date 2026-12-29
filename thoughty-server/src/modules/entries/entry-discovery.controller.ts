import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { AuthenticatedUser, CurrentUser } from '@/common/decorators';
import { JwtAuthGuard } from '@/modules/auth/guards';
import {
  ComfortReadsResponseDto,
  EntryCalendarResponseDto,
  EntryDatesResponseDto,
  EntryHighlightsResponseDto,
  EntryLookupResponseDto,
  EntryReaderResponseDto,
  FirstEntryResponseDto,
  GetComfortReadsQueryDto,
  GetEntryByDateQueryDto,
  GetEntryCalendarQueryDto,
  GetEntryReaderQueryDto,
  GetFirstEntryQueryDto,
  GetHighlightsQueryDto,
  GetOpenTasksQueryDto,
  GetRandomEntryQueryDto,
  OpenTasksResponseDto,
  RandomEntryResponseDto,
} from './dto';
import { EntriesService } from './entries.service';

/**
 * Read-only journal discovery & navigation views under `/entries/*` (dates, calendar, open tasks,
 * random, comfort reads, reader, first, by-date, highlights). Registered before `EntriesController`
 * so static paths always precede parameterized `:id` routes.
 */
@ApiTags('Entries')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('entries')
export class EntryDiscoveryController {
  constructor(private readonly entriesService: EntriesService) {}

  @Get('dates')
  @ApiOperation({ operationId: 'EntriesController_getDates', summary: 'Get all distinct dates that have entries' })
  @ApiResponse({
    status: 200,
    description: 'Array of dates with entries',
    type: EntryDatesResponseDto,
  })
  async getDates(@CurrentUser() user: AuthenticatedUser): Promise<{ dates: string[] }> {
    return this.entriesService.getDates(user.userId);
  }

  @Get('calendar')
  @ApiOperation({
    operationId: 'EntriesController_getCalendarMonth',
    summary: "A month's entries for the journal calendar",
    description:
      'Short summaries (title, the start of the text, time of day and mood) of the entries of one month that ' +
      'match the journal filters, by day and in each day\'s order. Entries in the recycle bin are left out.',
  })
  @ApiResponse({ status: 200, description: "The month's entries", type: EntryCalendarResponseDto })
  @ApiResponse({ status: 400, description: 'The month is not YYYY-MM, or a filter is invalid' })
  async getCalendarMonth(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: GetEntryCalendarQueryDto,
  ): Promise<EntryCalendarResponseDto> {
    return this.entriesService.getCalendarMonth(user.userId, query);
  }

  @Get('open-tasks')
  @ApiOperation({
    operationId: 'EntriesController_getOpenTasks',
    summary: 'The unticked task list items across the journal',
    description:
      'Every unticked task list item (`- [ ]`, `* [ ]`, `+ [ ]` or `1. [ ]`, nested or quoted) of the writer\'s ' +
      'Markdown entries and those of the diaries shared with them (each saying who wrote it), newest entries first ' +
      'and top to bottom in each, with the entry\'s date and title. ' +
      'Lines in code blocks are not tasks. Sealed time capsules and entries in the recycle bin are left out; ' +
      'archived entries count. Tick one with `PATCH /entries/{id}/tasks`, sending its `line` and `text`.',
  })
  @ApiResponse({ status: 200, description: 'One page of open tasks', type: OpenTasksResponseDto })
  @ApiResponse({ status: 400, description: 'The diary, page or page size is invalid' })
  async getOpenTasks(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: GetOpenTasksQueryDto,
  ): Promise<OpenTasksResponseDto> {
    return this.entriesService.getOpenTasks(user.userId, query);
  }

  @Get('random')
  @ApiOperation({
    operationId: 'EntriesController_getRandomEntry',
    summary: 'A random entry among the journal filters',
    description:
      'Picks one entry, every match equally likely, among those the journal list shows with the same filters; ' +
      'the journal then opens the list `around` it. Sealed time capsules and ' +
      'entries in the recycle bin are never picked; with `excludeId`, that entry comes back only when it is ' +
      'the only match.',
  })
  @ApiResponse({ status: 200, description: 'The picked entry', type: RandomEntryResponseDto })
  @ApiResponse({ status: 400, description: 'A filter is invalid' })
  @ApiResponse({ status: 404, description: 'No entry matches the filters' })
  async getRandomEntry(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: GetRandomEntryQueryDto,
  ): Promise<RandomEntryResponseDto> {
    return this.entriesService.getRandomEntry(user.userId, query);
  }

  @Get('comfort-reads')
  @ApiOperation({
    operationId: 'EntriesController_getComfortReads',
    summary: 'A few favorite or gratitude entries to reread',
    description:
      'Up to three of the writer\'s entries or those of the diaries shared with them (each saying who wrote it), ' +
      'picked at random among those marked as favorites or tagged ' +
      '`gratitude`, `grateful` or `reconnaissance` (any case), with the start of their text. The web offers them ' +
      'after the writer records a very low mood. Sealed time capsules, entries in the recycle bin and `excludeId` ' +
      '(the entry just written) are never picked; with none to offer, the list is empty.',
  })
  @ApiResponse({ status: 200, description: 'The picked entries', type: ComfortReadsResponseDto })
  @ApiResponse({ status: 400, description: '`excludeId` is invalid' })
  async getComfortReads(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: GetComfortReadsQueryDto,
  ): Promise<ComfortReadsResponseDto> {
    return this.entriesService.getComfortReads(user.userId, query);
  }

  @Get('reader')
  @ApiOperation({
    operationId: 'EntriesController_readEntry',
    summary: 'One entry of the journal filters, read like a book',
    description:
      'An entry among those the journal list shows with the same filters (optionally only one day or one ' +
      'month of them), whole, with the entries before and after it oldest first, its place and how many are ' +
      'read. Without `entryId`, the oldest. An entry of a diary shared with the writer says who wrote it. Sealed ' +
      'time capsules and entries in the recycle bin are left out.',
  })
  @ApiResponse({ status: 200, description: 'The entry and its neighbours', type: EntryReaderResponseDto })
  @ApiResponse({ status: 400, description: 'A filter, the day, the month or the entry ID is invalid' })
  @ApiResponse({ status: 404, description: 'No entry matches, or the entry asked for is not among them' })
  async readEntry(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: GetEntryReaderQueryDto,
  ): Promise<EntryReaderResponseDto> {
    return this.entriesService.readEntry(user.userId, query);
  }

  @Get('first')
  @ApiOperation({
    operationId: 'EntriesController_getFirstEntry',
    summary: 'The first entry of a year or month among the journal filters, and the years and months with entries',
  })
  @ApiResponse({ status: 200, description: 'The entry to open the list around', type: FirstEntryResponseDto })
  async getFirstEntry(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: GetFirstEntryQueryDto,
  ) {
    return this.entriesService.getFirstEntry(user.userId, query);
  }

  @Get('by-date')
  @ApiOperation({ operationId: 'EntriesController_getEntryByDate', summary: 'Find an entry by date and optional index' })
  @ApiResponse({ status: 200, description: 'Entry found', type: EntryLookupResponseDto })
  async getEntryByDate(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: GetEntryByDateQueryDto,
  ) {
    return this.entriesService.getEntryByDate(user.userId, query);
  }

  @Get('highlights')
  @ApiOperation({
    operationId: 'EntriesController_getHighlights',
    summary: 'Get random thought and entries from this day in previous years',
    description:
      'The random entry and On this day read the diaries shared with the writer too, each such entry saying who ' +
      'wrote it; the opened capsules, reread reminders and people are the writer\'s own.',
  })
  @ApiResponse({ status: 200, description: 'Highlights data', type: EntryHighlightsResponseDto })
  async getHighlights(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: GetHighlightsQueryDto,
  ): Promise<EntryHighlightsResponseDto> {
    return this.entriesService.getHighlights(user.userId, query);
  }
}
