import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { AuthenticatedUser, CurrentUser } from '@/common/decorators';
import { SuccessResponseDto } from '@/common/dto';
import { RequireFeature } from '@/common/feature-flags';
import {
  CreateLifeAreaDto,
  CreateLifeSubAreaDto,
  LifeAreaDetailResponseDto,
  LifeAreaListResponseDto,
  LifeAreaResponseDto,
  LifeSubAreaResponseDto,
  ReorderLifeItemsDto,
  UpdateLifeAreaDto,
  UpdateLifeSubAreaDto,
} from './dto';
import { LifeAreasService } from './life-areas.service';
import { LifeMetricsService } from './life-metrics.service';

const AREA_NOT_FOUND = 'Life area not found (`LIFE_AREA_NOT_FOUND`)';
const SUB_AREA_NOT_FOUND = 'Sub-area not found (`LIFE_SUB_AREA_NOT_FOUND`)';

@ApiTags('Life ERP')
@ApiBearerAuth()
@RequireFeature('lifeErp')
@Controller('life')
export class LifeAreasController {
  constructor(
    private readonly areas: LifeAreasService,
    private readonly metrics: LifeMetricsService,
  ) {}

  @Get('areas')
  @ApiOperation({ summary: 'List the writer’s Life ERP areas, in their order, archived ones included' })
  @ApiResponse({ status: 200, description: 'The areas and the limit', type: LifeAreaListResponseDto })
  list(@CurrentUser() user: AuthenticatedUser): Promise<LifeAreaListResponseDto> {
    return this.areas.list(user.userId);
  }

  @Post('areas')
  @ApiOperation({ summary: 'Add an area of life to track, last in the order' })
  @ApiResponse({ status: 201, description: 'Area added', type: LifeAreaResponseDto })
  @ApiResponse({ status: 400, description: 'Invalid area, dates that end before they start or fall outside 1900 to 2100 (`LIFE_DATES_INVALID`), or the area limit is reached (`LIFE_AREA_LIMIT_REACHED`)' })
  @ApiResponse({ status: 404, description: 'Another writer’s life era (`LIFE_ERA_NOT_FOUND`)' })
  @ApiResponse({ status: 409, description: 'An area with this name already exists (`LIFE_AREA_NAME_TAKEN`)' })
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateLifeAreaDto): Promise<LifeAreaResponseDto> {
    return this.areas.create(user.userId, dto);
  }

  @Put('areas/order')
  @ApiOperation({ summary: 'Put the writer’s areas in a new order' })
  @ApiResponse({ status: 200, description: 'The areas in their new order', type: LifeAreaListResponseDto })
  @ApiResponse({ status: 400, description: 'The ids are not every area once (`LIFE_ORDER_INVALID`)' })
  reorder(@CurrentUser() user: AuthenticatedUser, @Body() dto: ReorderLifeItemsDto): Promise<LifeAreaListResponseDto> {
    return this.areas.reorder(user.userId, dto.ids);
  }

  @Get('areas/:id')
  @ApiOperation({ summary: 'One area with its sub-areas and metrics, archived metrics included' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'The area', type: LifeAreaDetailResponseDto })
  @ApiResponse({ status: 404, description: AREA_NOT_FOUND })
  describe(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIntPipe) id: number): Promise<LifeAreaDetailResponseDto> {
    return this.metrics.describeArea(user.userId, id);
  }

  @Patch('areas/:id')
  @ApiOperation({ summary: 'Rename an area, change its icon, colour, description or dates, or archive it' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Area changed', type: LifeAreaResponseDto })
  @ApiResponse({ status: 400, description: 'Dates that end before they start or fall outside 1900 to 2100 (`LIFE_DATES_INVALID`)' })
  @ApiResponse({ status: 404, description: `${AREA_NOT_FOUND}, or another writer’s life era (\`LIFE_ERA_NOT_FOUND\`)` })
  @ApiResponse({ status: 409, description: 'An area with this name already exists (`LIFE_AREA_NAME_TAKEN`)' })
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateLifeAreaDto,
  ): Promise<LifeAreaResponseDto> {
    return this.areas.update(user.userId, id, dto);
  }

  @Delete('areas/:id')
  @ApiOperation({ summary: 'Delete an area with its sub-areas, metrics and values' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Area deleted', type: SuccessResponseDto })
  @ApiResponse({ status: 404, description: AREA_NOT_FOUND })
  @ApiResponse({
    status: 409,
    description: 'A formula of another area reads one of its metrics (`LIFE_METRIC_USED_IN_FORMULA`), or one of its logs feeds a metric of another area (`LIFE_LOG_FEEDS_METRIC`)',
  })
  delete(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIntPipe) id: number): Promise<SuccessResponseDto> {
    return this.areas.delete(user.userId, id);
  }

  @Post('areas/:id/sub-areas')
  @ApiOperation({ summary: 'Add a sub-area to group the area’s metrics' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 201, description: 'Sub-area added', type: LifeSubAreaResponseDto })
  @ApiResponse({ status: 400, description: 'Invalid name, or the sub-area limit is reached (`LIFE_SUB_AREA_LIMIT_REACHED`)' })
  @ApiResponse({ status: 404, description: AREA_NOT_FOUND })
  @ApiResponse({ status: 409, description: 'A sub-area with this name already exists in the area (`LIFE_SUB_AREA_NAME_TAKEN`)' })
  createSubArea(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreateLifeSubAreaDto,
  ): Promise<LifeSubAreaResponseDto> {
    return this.areas.createSubArea(user.userId, id, dto);
  }

  @Patch('sub-areas/:id')
  @ApiOperation({ summary: 'Rename a sub-area' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Sub-area renamed', type: LifeSubAreaResponseDto })
  @ApiResponse({ status: 404, description: SUB_AREA_NOT_FOUND })
  @ApiResponse({ status: 409, description: 'A sub-area with this name already exists in the area (`LIFE_SUB_AREA_NAME_TAKEN`)' })
  updateSubArea(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateLifeSubAreaDto,
  ): Promise<LifeSubAreaResponseDto> {
    return this.areas.updateSubArea(user.userId, id, dto);
  }

  @Delete('sub-areas/:id')
  @ApiOperation({ summary: 'Delete a sub-area; its metrics stay in the area with their values' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Sub-area deleted', type: SuccessResponseDto })
  @ApiResponse({ status: 404, description: SUB_AREA_NOT_FOUND })
  deleteSubArea(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIntPipe) id: number): Promise<SuccessResponseDto> {
    return this.areas.deleteSubArea(user.userId, id);
  }
}
