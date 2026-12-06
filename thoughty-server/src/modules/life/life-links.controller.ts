import { Body, Controller, Delete, Get, Param, ParseIntPipe, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { AuthenticatedUser, CurrentUser } from '@/common/decorators';
import { SuccessResponseDto } from '@/common/dto';
import { RequireFeature } from '@/common/feature-flags';
import {
  CreateLifeEntryLinkDto,
  LifeAreaEntriesQueryDto,
  LifeAreaEntriesResponseDto,
  LifeCheckInQueryDto,
  LifeCheckInResponseDto,
  LifeEntryLinkListResponseDto,
  LifeEntryLinkResponseDto,
} from './dto';
import { LifeAreaEntriesService } from './life-area-entries.service';
import { LifeCheckInService } from './life-check-in.service';
import { LifeEntryLinksService } from './life-entry-links.service';

/**
 * Life ERP's links to the journal and the check-in (ADR 0029 › Links and check-ins): entries written about a value, the
 * entries of an area's diary and tags, and what the periodic check-in asks for.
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
  ) {}

  @Get('entry-links')
  @ApiOperation({ summary: 'Every entry written about a value of your metrics (notes on values), the latest period first' })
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

  @Delete('entry-links/:id')
  @ApiOperation({ summary: 'Take a note’s link to a value away; the entry stays as it is' })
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
}
