import { Body, Controller, Delete, Get, Param, ParseIntPipe, Post, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AuthenticatedUser, CurrentUser, RATE_LIMITS, SuccessResponseDto, throttleDefault } from '@/common';
import { RequireFeature } from '@/common/feature-flags';
import { ReaderListDto, ReaderListsResponseDto, SaveReaderListDto } from './dto';
import { ReaderListsService } from './reader-lists.service';

@ApiTags('Social')
@ApiBearerAuth()
@RequireFeature('publicSharing')
@Controller('reader-lists')
export class ReaderListsController {
  constructor(private readonly readerListsService: ReaderListsService) {}

  @Get()
  @ApiOperation({ summary: 'List the current user’s lists of approved followers, to share entries with' })
  @ApiResponse({ status: 200, description: 'The lists, by name, with their members', type: ReaderListsResponseDto })
  list(@CurrentUser() user: AuthenticatedUser): Promise<ReaderListsResponseDto> {
    return this.readerListsService.list(user.userId);
  }

  @Post()
  @Throttle(throttleDefault(RATE_LIMITS.socialWrite))
  @ApiOperation({ summary: 'Make a list of approved followers ("Family")' })
  @ApiResponse({ status: 201, description: 'The list as saved', type: ReaderListDto })
  @ApiResponse({ status: 400, description: 'AUDIENCE_NOT_FOLLOWER: a member is not an approved follower' })
  @ApiResponse({
    status: 409,
    description: 'READER_LIST_NAME_TAKEN: another list has this name; READER_LIST_LIMIT_REACHED: 50 lists already',
  })
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: SaveReaderListDto): Promise<ReaderListDto> {
    return this.readerListsService.create(user.userId, dto);
  }

  @Put(':id')
  @Throttle(throttleDefault(RATE_LIMITS.socialWrite))
  @ApiOperation({ summary: 'Rename a list and set its members; the entries shared with it follow at once' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'The list as saved', type: ReaderListDto })
  @ApiResponse({ status: 400, description: 'AUDIENCE_NOT_FOLLOWER: a member is not an approved follower' })
  @ApiResponse({ status: 404, description: 'READER_LIST_NOT_FOUND' })
  @ApiResponse({ status: 409, description: 'READER_LIST_NAME_TAKEN: another list has this name' })
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: SaveReaderListDto,
  ): Promise<ReaderListDto> {
    return this.readerListsService.update(user.userId, id, dto);
  }

  @Delete(':id')
  @Throttle(throttleDefault(RATE_LIMITS.socialWrite))
  @ApiOperation({ summary: 'Delete a list: the entries shared with it lose the readers it gave them' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'The list is deleted', type: SuccessResponseDto })
  @ApiResponse({ status: 404, description: 'READER_LIST_NOT_FOUND' })
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<{ success: boolean }> {
    return this.readerListsService.remove(user.userId, id);
  }
}
