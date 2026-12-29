import { Body, Controller, Delete, Get, Param, ParseIntPipe, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { AuthenticatedUser, CurrentUser } from '@/common/decorators';
import { SuccessResponseDto } from '@/common/dto';
import { RequireFeature } from '@/common/feature-flags';
import {
  CreateLifeAreaEntryLinkDto,
  CreateLifeCheckInReflectionDto,
  CreateLifeEntryLinkDto,
  CreateLifeItemEntryLinkDto,
  LifeAreaEntriesQueryDto,
  LifeAreaEntriesResponseDto,
  LifeCheckInQueryDto,
  LifeCheckInReflectionResponseDto,
  LifeCheckInResponseDto,
  LifeEntryLinkListResponseDto,
  LifeEntryLinkResponseDto,
} from './dto';
import { LifeAreaEntriesService } from './life-area-entries.service';
import { LifeCheckInReflectionsService } from './life-check-in-reflections.service';
import { LifeCheckInService } from './life-check-in.service';
import { LifeEntryLinksService } from './life-entry-links.service';

/**
 * Life ERP's links to the journal and the check-in (ADR 0029 › Links and check-ins): entries written about a value or a
 * log item, the entries of an area's diary and tags, what the periodic check-in asks for and its reflections.
 */
@ApiTags('Life ERP')
@ApiBearerAuth()
@RequireFeature('lifeErp')
@Controller('life')
export class LifeLinksController {
  constructor(
    private readonly links: LifeEntryLinksService,
    private readonly areaEntries: LifeAreaEntriesService,
    private readonly checkIn: LifeCheckInService,
    private readonly reflections: LifeCheckInReflectionsService,
  ) {}

  @Get('entry-links')
  @ApiOperation({ summary: 'Every entry written about a value of your metrics (notes on values) or about a log item, the latest first' })
  @ApiResponse({ status: 200, description: 'The links', type: LifeEntryLinkListResponseDto })
  listLinks(@CurrentUser() user: AuthenticatedUser): Promise<LifeEntryLinkListResponseDto> {
    return this.links.list(user.userId);
  }

  @Post('metrics/:id/entry-links')
  @ApiOperation({
    summary: 'Link one of your entries to a period of a metric, as a note on its value',
    description: 'Linking it again changes nothing. A value holds at most 20 entries, and an entry is about 20 values at most.',
  })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 201, description: 'The link', type: LifeEntryLinkResponseDto })
  @ApiResponse({ status: 400, description: 'A period of another shape (`LIFE_PERIOD_INVALID`), or the limit is reached (`LIFE_ENTRY_LINK_LIMIT_REACHED`)' })
  @ApiResponse({ status: 404, description: 'Metric not found (`LIFE_METRIC_NOT_FOUND`), or the entry is not one of yours out of the recycle bin (`ENTRY_NOT_FOUND`)' })
  @ApiResponse({ status: 409, description: 'The metric is archived (`LIFE_METRIC_ARCHIVED`)' })
  link(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreateLifeEntryLinkDto,
  ): Promise<LifeEntryLinkResponseDto> {
    return this.links.link(user.userId, id, dto);
  }

  @Post('areas/:id/entry-links')
  @ApiOperation({
    summary: 'Link one of your entries to a period of an area as a whole (not tied to one metric)',
    description: 'Linking it again changes nothing. A period holds at most 20 entries, and an entry is about 20 values, periods and items at most.',
  })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 201, description: 'The link', type: LifeEntryLinkResponseDto })
  @ApiResponse({ status: 400, description: 'A period of another shape (`LIFE_PERIOD_INVALID`), or the limit is reached (`LIFE_ENTRY_LINK_LIMIT_REACHED`)' })
  @ApiResponse({ status: 404, description: 'Area not found (`LIFE_AREA_NOT_FOUND`), or the entry is not one of yours out of the recycle bin (`ENTRY_NOT_FOUND`)' })
  linkArea(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreateLifeAreaEntryLinkDto,
  ): Promise<LifeEntryLinkResponseDto> {
    return this.links.linkArea(user.userId, id, dto);
  }

  @Post('log-items/:id/entry-links')
  @ApiOperation({
    summary: 'Link one of your entries to a log item, as an entry about it (a trip, a book)',
    description: 'Linking it again changes nothing. An item holds at most 20 entries, and an entry is about 20 values and items at most.',
  })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 201, description: 'The link', type: LifeEntryLinkResponseDto })
  @ApiResponse({ status: 400, description: 'The limit is reached (`LIFE_ENTRY_LINK_LIMIT_REACHED`)' })
  @ApiResponse({ status: 404, description: 'Item not found (`LIFE_LOG_ITEM_NOT_FOUND`), or the entry is not one of yours out of the recycle bin (`ENTRY_NOT_FOUND`)' })
  @ApiResponse({ status: 409, description: 'The item’s log is archived (`LIFE_LOG_ARCHIVED`)' })
  linkItem(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreateLifeItemEntryLinkDto,
  ): Promise<LifeEntryLinkResponseDto> {
    return this.links.linkItem(user.userId, id, dto.entryId);
  }

  @Delete('entry-links/:id')
  @ApiOperation({ summary: 'Take an entry’s link to a value or a log item away; the entry stays as it is' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Link removed', type: SuccessResponseDto })
  @ApiResponse({ status: 404, description: 'Link not found (`LIFE_ENTRY_LINK_NOT_FOUND`)' })
  unlink(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIntPipe) id: number): Promise<SuccessResponseDto> {
    return this.links.unlink(user.userId, id);
  }

  @Get('areas/:id/entries')
  @ApiOperation({ summary: 'Your latest entries in the area’s diary or carrying one of its tags' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'The entries', type: LifeAreaEntriesResponseDto })
  @ApiResponse({ status: 404, description: 'Life area not found (`LIFE_AREA_NOT_FOUND`)' })
  listAreaEntries(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Query() query: LifeAreaEntriesQueryDto,
  ): Promise<LifeAreaEntriesResponseDto> {
    return this.areaEntries.list(user.userId, id, query.limit);
  }

  @Get('log-items/:id/entries')
  @ApiOperation({ summary: 'Your entries written during a log item’s days (such as a trip)' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'The entries written during the item’s days', type: LifeAreaEntriesResponseDto })
  @ApiResponse({ status: 404, description: 'Log item not found (`LIFE_LOG_ITEM_NOT_FOUND`)' })
  listLogItemEntries(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Query() query: LifeAreaEntriesQueryDto,
  ): Promise<LifeAreaEntriesResponseDto> {
    return this.areaEntries.listForLogItem(user.userId, id, query.limit);
  }

  @Get('check-in')
  @ApiOperation({
    summary: 'What the periodic check-in fills: the metrics it asks for across your tracked areas, with their recent values and notes',
    description: 'The screen works out which periods are due from `today` (this period and the one before, within each metric’s dates).',
  })
  @ApiResponse({ status: 200, description: 'The areas, metrics, values and notes', type: LifeCheckInResponseDto })
  @ApiResponse({ status: 400, description: 'A day that is not `YYYY-MM-DD` (`VALIDATION_FAILED`)' })
  describeCheckIn(@CurrentUser() user: AuthenticatedUser, @Query() query: LifeCheckInQueryDto): Promise<LifeCheckInResponseDto> {
    return this.checkIn.describe(user.userId, query.today);
  }

  @Post('check-in/reflections')
  @ApiOperation({
    summary: 'Keep one of your entries as the reflection of a day’s check-in',
    description: 'An entry is one day’s reflection at most: keeping it again moves it to that day. A day keeps 20 at most.',
  })
  @ApiResponse({ status: 201, description: 'The reflection', type: LifeCheckInReflectionResponseDto })
  @ApiResponse({ status: 400, description: 'A day that is not `YYYY-MM-DD` (`VALIDATION_FAILED`), or the limit is reached (`LIFE_REFLECTION_LIMIT_REACHED`)' })
  @ApiResponse({ status: 404, description: 'The entry is not one of yours out of the recycle bin (`ENTRY_NOT_FOUND`)' })
  createReflection(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateLifeCheckInReflectionDto): Promise<LifeCheckInReflectionResponseDto> {
    return this.reflections.create(user.userId, dto);
  }

  @Delete('check-in/reflections/:id')
  @ApiOperation({ summary: 'Let a check-in’s reflection go; the entry stays as it is' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Reflection removed', type: SuccessResponseDto })
  @ApiResponse({ status: 404, description: 'Reflection not found (`LIFE_REFLECTION_NOT_FOUND`)' })
  deleteReflection(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIntPipe) id: number): Promise<SuccessResponseDto> {
    return this.reflections.delete(user.userId, id);
  }
}
