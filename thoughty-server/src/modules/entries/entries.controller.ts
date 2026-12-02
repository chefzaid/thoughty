import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  ParseIntPipe,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiParam } from '@nestjs/swagger';
import { EntriesService } from './entries.service';
import {
  CreateEntryDto,
  UpdateEntryDto,
  UpdateEntryTaskDto,
  UpdateVisibilityDto,
  UpdateFavoriteDto,
  UpdateArchivedDto,
  UpdatePinnedDto,
  BulkOperationDto,
  RenameTagDto,
  DeleteTagQueryDto,
  TagUsageListResponseDto,
  ReorderEntriesDto,
  GetEntriesQueryDto,
  GetFirstEntryQueryDto,
  GetEntryByDateQueryDto,
  GetHighlightsQueryDto,
  GetEntryCalendarQueryDto,
  EntryCalendarResponseDto,
  GetRandomEntryQueryDto,
  RandomEntryResponseDto,
  GetComfortReadsQueryDto,
  ComfortReadsResponseDto,
  GetEntryReaderQueryDto,
  EntryReaderResponseDto,
  GetOpenTasksQueryDto,
  OpenTasksResponseDto,
  DeleteAllQueryDto,
  EntriesListResponseDto,
  EntryDatesResponseDto,
  FirstEntryResponseDto,
  EntryLookupResponseDto,
  EntryBacklinksResponseDto,
  CreateEntryResponseDto,
  EntryMutationResponseDto,
  CountedMutationResponseDto,
  DeleteAllResponseDto,
  EntryHighlightsResponseDto,
  EntryRevisionResponseDto,
  toEntryRevisionResponse,
} from './dto';
import { SuccessResponseDto } from '@/common/dto';
import { JwtAuthGuard } from '@/modules/auth/guards';
import { CurrentUser, AuthenticatedUser } from '@/common/decorators';

@ApiTags('Entries')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('entries')
export class EntriesController {
  constructor(private readonly entriesService: EntriesService) {}

  @Get()
  @ApiOperation({
    summary: 'A batch of the journal list, with its filters',
    description:
      'Reads the list a batch at a time for infinite scroll: from the start, `after` the `nextCursor` of the batch '
      + 'before, `before` the `prevCursor` of the batch after, or `around` an entry, to open the list at it.',
  })
  @ApiResponse({ status: 200, description: 'A batch of entries', type: EntriesListResponseDto })
  @ApiResponse({ status: 400, description: 'A filter or cursor is invalid, or `after`, `before` and `around` are combined' })
  @ApiResponse({ status: 404, description: 'ENTRY_NOT_FOUND: the filters leave out the entry `around` names' })
  async getEntries(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: GetEntriesQueryDto,
  ): Promise<EntriesListResponseDto> {
    return this.entriesService.getEntries(user.userId, query);
  }

  @Get('dates')
  @ApiOperation({ summary: 'Get all distinct dates that have entries' })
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
  @ApiOperation({ summary: 'Find an entry by date and optional index' })
  @ApiResponse({ status: 200, description: 'Entry found', type: EntryLookupResponseDto })
  async getEntryByDate(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: GetEntryByDateQueryDto,
  ) {
    return this.entriesService.getEntryByDate(user.userId, query);
  }

  @Get('highlights')
  @ApiOperation({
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

  @Get('tags')
  @ApiOperation({
    summary: "List the current user's tags with entry counts",
    description:
      'Each tag of your entries and of the other members\' entries of the diaries shared with you, with how many of ' +
      'yours use it (`count`) and how many of theirs (`sharedCount`).',
  })
  @ApiResponse({ status: 200, description: 'Tag usage', type: TagUsageListResponseDto })
  async getTagUsage(@CurrentUser() user: AuthenticatedUser): Promise<TagUsageListResponseDto> {
    return this.entriesService.getTagUsage(user.userId);
  }

  @Get(':id/backlinks')
  @ApiOperation({ summary: 'Get entries that reference this entry' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({
    status: 200,
    description: 'Entries referencing this entry',
    type: EntryBacklinksResponseDto,
  })
  async getBacklinks(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<EntryBacklinksResponseDto> {
    return this.entriesService.getBacklinks(user.userId, id);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new entry' })
  @ApiResponse({ status: 201, description: 'Entry created', type: CreateEntryResponseDto })
  @ApiResponse({ status: 403, description: 'PUBLIC_FEED_OFF: a public entry while Share in the public feed is off' })
  @ApiResponse({ status: 503, description: 'FEATURE_DISABLED: a public entry while public sharing is off' })
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateEntryDto,
  ): Promise<CreateEntryResponseDto> {
    return this.entriesService.create(user.userId, dto);
  }

  @Post('bulk')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Perform bulk operations on entries' })
  @ApiResponse({
    status: 200,
    description: 'Bulk operation completed',
    type: CountedMutationResponseDto,
  })
  @ApiResponse({ status: 403, description: 'PUBLIC_FEED_OFF: making entries public while Share in the public feed is off' })
  @ApiResponse({ status: 503, description: 'FEATURE_DISABLED: making entries public while public sharing is off' })
  async bulkOperation(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: BulkOperationDto,
  ): Promise<CountedMutationResponseDto> {
    return this.entriesService.bulkOperation(user.userId, dto);
  }

  @Patch('tags/rename')
  @ApiOperation({
    summary: "Rename a tag across all of the current user's entries",
    description: 'Your own entries only, those in shared diaries included; the other members\' entries keep their tags.',
  })
  @ApiResponse({
    status: 200,
    description: 'Tag renamed across entries',
    type: CountedMutationResponseDto,
  })
  async renameTag(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: RenameTagDto,
  ): Promise<CountedMutationResponseDto> {
    return this.entriesService.renameTag(user.userId, dto.oldTag, dto.newTag);
  }

  @Patch('reorder')
  @ApiOperation({ summary: 'Reorder entries within a single day' })
  @ApiResponse({ status: 200, description: 'Entries reordered', type: SuccessResponseDto })
  async reorderEntries(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: ReorderEntriesDto,
  ): Promise<SuccessResponseDto> {
    return this.entriesService.reorderEntries(user.userId, dto.date, dto.orderedIds);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update an existing entry' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Entry updated', type: EntryMutationResponseDto })
  @ApiResponse({ status: 409, description: 'The entry is a sealed time capsule' })
  @ApiResponse({ status: 403, description: 'PUBLIC_FEED_OFF: making an entry public while Share in the public feed is off' })
  @ApiResponse({ status: 503, description: 'FEATURE_DISABLED: making a private entry public while public sharing is off' })
  async update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateEntryDto,
  ) {
    return this.entriesService.update(user.userId, id, dto);
  }

  @Patch(':id/tasks')
  @ApiOperation({
    summary: 'Tick or untick a task list item of a Markdown entry',
    description:
      'Sets the task on one line of the entry text (`- [ ]` or `- [x]`) as done or not, and changes nothing ' +
      'else. The previous version goes to the revision history, except when the latest revision is under ten ' +
      'minutes old and the entry has changed since only in its ticks, so a run of ticks keeps one revision. ' +
      'Lines in code blocks are not tasks. With `text`, the task on the line must still read that way.',
  })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Task updated', type: EntryMutationResponseDto })
  @ApiResponse({ status: 400, description: 'The entry is not Markdown' })
  @ApiResponse({ status: 404, description: 'Entry not found' })
  @ApiResponse({
    status: 409,
    description:
      'The line is not a task list item (the entry changed elsewhere; `ENTRY_TASK_CHANGED`), the task there no ' +
      'longer reads as `text` (`ENTRY_TASK_STALE`), or the entry is a sealed time capsule',
  })
  async setTask(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateEntryTaskDto,
  ) {
    return this.entriesService.setTask(user.userId, id, dto);
  }

  @Post(':id/unseal')
  @ApiOperation({
    summary: 'Open a sealed time capsule early',
    description:
      'Opens one of your sealed entries now instead of on its date: its title, text, tags, mood and ' +
      'attachments come back, and it can be edited again. Opening early sends no email.',
  })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 201, description: 'The entry, opened', type: EntryMutationResponseDto })
  @ApiResponse({ status: 404, description: 'Entry not found' })
  @ApiResponse({ status: 409, description: 'The entry is not sealed' })
  async unseal(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<EntryMutationResponseDto> {
    return this.entriesService.unseal(user.userId, id);
  }

  @Patch(':id/visibility')
  @ApiOperation({ summary: 'Make an entry private, public, or shared with selected people (`audience`)' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Visibility updated', type: EntryMutationResponseDto })
  @ApiResponse({
    status: 400,
    description: 'AUDIENCE_REQUIRED: `selected` names no one; AUDIENCE_NOT_FOLLOWER: someone named is not an approved follower',
  })
  @ApiResponse({ status: 404, description: 'ENTRY_NOT_FOUND, or READER_LIST_NOT_FOUND for a list that is not the writer’s' })
  @ApiResponse({ status: 409, description: 'The entry is a sealed time capsule, or locked, which stays private' })
  @ApiResponse({ status: 403, description: 'PUBLIC_FEED_OFF: making an entry public while Share in the public feed is off' })
  @ApiResponse({ status: 503, description: 'FEATURE_DISABLED: sharing a private entry while public sharing is off' })
  async updateVisibility(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateVisibilityDto,
  ) {
    return this.entriesService.updateVisibility(user.userId, id, dto.visibility, dto.audience);
  }

  @Patch(':id/favorite')
  @ApiOperation({ summary: 'Toggle favorite status of an entry' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({
    status: 200,
    description: 'Favorite status updated',
    type: EntryMutationResponseDto,
  })
  async toggleFavorite(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateFavoriteDto,
  ) {
    return this.entriesService.toggleFavorite(user.userId, id, dto.isFavorite);
  }

  @Patch(':id/archive')
  @ApiOperation({ summary: 'Toggle archive status of an entry' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({
    status: 200,
    description: 'Archive status updated',
    type: EntryMutationResponseDto,
  })
  async toggleArchived(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateArchivedDto,
  ) {
    return this.entriesService.toggleArchived(user.userId, id, dto.isArchived);
  }

  @Patch(':id/pinned')
  @ApiOperation({ summary: 'Toggle pinned status of an entry' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({
    status: 200,
    description: 'Pinned status updated',
    type: EntryMutationResponseDto,
  })
  async togglePinned(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdatePinnedDto,
  ) {
    return this.entriesService.togglePinned(user.userId, id, dto.isPinned);
  }

  @Get(':id/history')
  @ApiOperation({ summary: 'Get revision history for an entry' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Earlier versions of the entry, newest first', type: [EntryRevisionResponseDto] })
  async getHistory(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<EntryRevisionResponseDto[]> {
    const revisions = await this.entriesService.getRevisions(user.userId, id);
    return revisions.map(toEntryRevisionResponse);
  }

  @Delete(':id/history/:revisionId')
  @ApiOperation({ summary: 'Delete a specific revision from entry history' })
  @ApiParam({ name: 'id', type: Number })
  @ApiParam({ name: 'revisionId', type: Number })
  @ApiResponse({ status: 200, description: 'Revision deleted', type: SuccessResponseDto })
  async deleteRevision(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Param('revisionId', ParseIntPipe) revisionId: number,
  ): Promise<SuccessResponseDto> {
    return this.entriesService.deleteRevision(user.userId, id, revisionId);
  }

  @Delete('all')
  @ApiOperation({ summary: 'Delete all entries (optionally filtered by diary)' })
  @ApiResponse({ status: 200, description: 'Entries deleted', type: DeleteAllResponseDto })
  async deleteAll(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: DeleteAllQueryDto,
  ): Promise<DeleteAllResponseDto> {
    return this.entriesService.deleteAll(user.userId, query.diaryId);
  }

  @Delete('tags')
  @ApiOperation({
    summary: "Remove a tag from all of the current user's entries",
    description: 'Your own entries only, those in shared diaries included; the other members\' entries keep their tags.',
  })
  @ApiResponse({ status: 200, description: 'Tag removed from entries', type: CountedMutationResponseDto })
  async deleteTag(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: DeleteTagQueryDto,
  ): Promise<CountedMutationResponseDto> {
    return this.entriesService.deleteTag(user.userId, query.tag);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete an entry' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Entry deleted', type: SuccessResponseDto })
  async delete(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<SuccessResponseDto> {
    return this.entriesService.delete(user.userId, id);
  }
}
