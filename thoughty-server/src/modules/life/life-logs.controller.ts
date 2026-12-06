import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { AuthenticatedUser, CurrentUser } from '@/common/decorators';
import { SuccessResponseDto } from '@/common/dto';
import { RequireFeature } from '@/common/feature-flags';
import {
  CreateLifeLogDto,
  CreateLifeLogFieldDto,
  CreateLifeLogItemDto,
  LifeLogFieldResponseDto,
  LifeLogItemListResponseDto,
  LifeLogItemResponseDto,
  LifeLogListResponseDto,
  LifeLogResponseDto,
  UpdateLifeLogDto,
  UpdateLifeLogFieldDto,
  UpdateLifeLogItemDto,
} from './dto';
import { LifeLogItemsService } from './life-log-items.service';
import { LifeLogsService } from './life-logs.service';

const AREA_NOT_FOUND = 'Life area not found (`LIFE_AREA_NOT_FOUND`)';
const LOG_NOT_FOUND = 'Log not found (`LIFE_LOG_NOT_FOUND`)';
const FIELD_NOT_FOUND = 'Log field not found (`LIFE_LOG_FIELD_NOT_FOUND`)';
const ITEM_NOT_FOUND = 'Log item not found (`LIFE_LOG_ITEM_NOT_FOUND`)';
const FIELD_INVALID = 'A range, unit or words the type does not take (`LIFE_METRIC_SCALE_INVALID`)';
const ITEM_INVALID = 'An end without a start, before it or outside 1900 to 2100 (`LIFE_DATES_INVALID`), or a value the field does not take (`LIFE_LOG_VALUE_INVALID`)';

/** Life ERP logs (ADR 0029 › Logs): an area's logs, the fields their items fill, and the items. */
@ApiTags('Life ERP')
@ApiBearerAuth()
@RequireFeature('lifeErp')
@Controller('life')
export class LifeLogsController {
  constructor(
    private readonly logs: LifeLogsService,
    private readonly items: LifeLogItemsService,
  ) {}

  @Get('areas/:id/logs')
  @ApiOperation({ summary: 'The area’s logs in their order, archived ones included, with their fields and item counts' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'The logs and the limits', type: LifeLogListResponseDto })
  @ApiResponse({ status: 404, description: AREA_NOT_FOUND })
  list(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIntPipe) id: number): Promise<LifeLogListResponseDto> {
    return this.logs.list(user.userId, id);
  }

  @Post('areas/:id/logs')
  @ApiOperation({ summary: 'Add a log to the area, with its first fields, last in the order' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 201, description: 'Log added', type: LifeLogResponseDto })
  @ApiResponse({ status: 400, description: `${FIELD_INVALID}, or the log limit is reached (\`LIFE_LOG_LIMIT_REACHED\`)` })
  @ApiResponse({ status: 404, description: AREA_NOT_FOUND })
  @ApiResponse({ status: 409, description: 'The area has a log of this name (`LIFE_LOG_NAME_TAKEN`), or two fields share a name (`LIFE_LOG_FIELD_NAME_TAKEN`)' })
  create(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIntPipe) id: number, @Body() dto: CreateLifeLogDto): Promise<LifeLogResponseDto> {
    return this.logs.create(user.userId, id, dto);
  }

  @Patch('logs/:id')
  @ApiOperation({ summary: 'Rename a log, change its icon, or archive it' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Log changed', type: LifeLogResponseDto })
  @ApiResponse({ status: 404, description: LOG_NOT_FOUND })
  @ApiResponse({ status: 409, description: 'The area has a log of this name (`LIFE_LOG_NAME_TAKEN`)' })
  update(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIntPipe) id: number, @Body() dto: UpdateLifeLogDto): Promise<LifeLogResponseDto> {
    return this.logs.update(user.userId, id, dto);
  }

  @Delete('logs/:id')
  @ApiOperation({ summary: 'Delete a log with its fields and items' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Log deleted', type: SuccessResponseDto })
  @ApiResponse({ status: 404, description: LOG_NOT_FOUND })
  @ApiResponse({ status: 409, description: 'The log feeds a metric (`LIFE_LOG_FEEDS_METRIC`)' })
  delete(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIntPipe) id: number): Promise<SuccessResponseDto> {
    return this.logs.delete(user.userId, id);
  }

  @Post('logs/:id/fields')
  @ApiOperation({ summary: 'Add a field to a log, last in its order' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 201, description: 'Field added', type: LifeLogFieldResponseDto })
  @ApiResponse({ status: 400, description: `${FIELD_INVALID}, or the field limit is reached (\`LIFE_LOG_FIELD_LIMIT_REACHED\`)` })
  @ApiResponse({ status: 404, description: LOG_NOT_FOUND })
  @ApiResponse({ status: 409, description: 'The log has a field of this name (`LIFE_LOG_FIELD_NAME_TAKEN`)' })
  createField(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIntPipe) id: number, @Body() dto: CreateLifeLogFieldDto): Promise<LifeLogFieldResponseDto> {
    return this.logs.createField(user.userId, id, dto);
  }

  @Patch('log-fields/:id')
  @ApiOperation({ summary: 'Rename a log field or change its definition; its type stays once items fill it' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Field changed', type: LifeLogFieldResponseDto })
  @ApiResponse({ status: 400, description: FIELD_INVALID })
  @ApiResponse({ status: 404, description: FIELD_NOT_FOUND })
  @ApiResponse({
    status: 409,
    description: 'The log has a field of this name (`LIFE_LOG_FIELD_NAME_TAKEN`), items fill it so its type stays (`LIFE_LOG_FIELD_HAS_VALUES`), '
      + 'values fall outside the new range or options (`LIFE_METRIC_VALUES_OUT_OF_RANGE`), or a metric sums it so it stays a number or an amount (`LIFE_LOG_FEEDS_METRIC`)',
  })
  updateField(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIntPipe) id: number, @Body() dto: UpdateLifeLogFieldDto): Promise<LifeLogFieldResponseDto> {
    return this.logs.updateField(user.userId, id, dto);
  }

  @Delete('log-fields/:id')
  @ApiOperation({ summary: 'Delete a log field with every item’s value for it' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Field deleted', type: SuccessResponseDto })
  @ApiResponse({ status: 404, description: FIELD_NOT_FOUND })
  @ApiResponse({ status: 409, description: 'A metric sums the field (`LIFE_LOG_FEEDS_METRIC`)' })
  deleteField(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIntPipe) id: number): Promise<SuccessResponseDto> {
    return this.logs.deleteField(user.userId, id);
  }

  @Get('logs/:id/items')
  @ApiOperation({ summary: 'Every item of a log with its values, the latest first' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'The items', type: LifeLogItemListResponseDto })
  @ApiResponse({ status: 404, description: LOG_NOT_FOUND })
  listItems(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIntPipe) id: number): Promise<LifeLogItemListResponseDto> {
    return this.items.list(user.userId, id);
  }

  @Post('logs/:id/items')
  @ApiOperation({ summary: 'Add an item to a log' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 201, description: 'Item added', type: LifeLogItemResponseDto })
  @ApiResponse({ status: 400, description: `${ITEM_INVALID}, or the item limit is reached (\`LIFE_LOG_ITEM_LIMIT_REACHED\`)` })
  @ApiResponse({ status: 404, description: `${LOG_NOT_FOUND}, or a field of another log (\`LIFE_LOG_FIELD_NOT_FOUND\`)` })
  @ApiResponse({ status: 409, description: 'The log is archived (`LIFE_LOG_ARCHIVED`)' })
  createItem(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIntPipe) id: number, @Body() dto: CreateLifeLogItemDto): Promise<LifeLogItemResponseDto> {
    return this.items.create(user.userId, id, dto);
  }

  @Patch('log-items/:id')
  @ApiOperation({ summary: 'Change a log item: its title, status, days, or the values of the fields sent' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Item changed', type: LifeLogItemResponseDto })
  @ApiResponse({ status: 400, description: ITEM_INVALID })
  @ApiResponse({ status: 404, description: `${ITEM_NOT_FOUND}, or a field of another log (\`LIFE_LOG_FIELD_NOT_FOUND\`)` })
  @ApiResponse({ status: 409, description: 'The log is archived (`LIFE_LOG_ARCHIVED`)' })
  updateItem(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIntPipe) id: number, @Body() dto: UpdateLifeLogItemDto): Promise<LifeLogItemResponseDto> {
    return this.items.update(user.userId, id, dto);
  }

  @Delete('log-items/:id')
  @ApiOperation({ summary: 'Delete a log item with its values' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Item deleted', type: SuccessResponseDto })
  @ApiResponse({ status: 404, description: ITEM_NOT_FOUND })
  @ApiResponse({ status: 409, description: 'The log is archived (`LIFE_LOG_ARCHIVED`)' })
  deleteItem(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIntPipe) id: number): Promise<SuccessResponseDto> {
    return this.items.delete(user.userId, id);
  }
}
