import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { AuthenticatedUser, CurrentUser } from '@/common/decorators';
import { SuccessResponseDto } from '@/common/dto';
import { RequireFeature } from '@/common/feature-flags';
import {
  CreateLifeDashboardDto,
  CreateLifeWidgetDto,
  LifeDashboardListResponseDto,
  LifeDashboardResponseDto,
  LifeWidgetResponseDto,
  ReorderLifeItemsDto,
  UpdateLifeDashboardDto,
  UpdateLifeWidgetDto,
} from './dto';
import { LifeDashboardsService } from './life-dashboards.service';

const WIDGET_INVALID = 'A field the widget’s kind does not read, a metric or a log missing for a kind that shows one, a metric holding no numbers, '
  + 'or a heatmap of a yearly metric (`LIFE_WIDGET_INVALID`)';
const SUBJECT_NOT_FOUND = 'The metric or log is not yours (`LIFE_METRIC_NOT_FOUND`, `LIFE_LOG_NOT_FOUND`)';
const DASHBOARD_NOT_FOUND = 'Dashboard not found (`LIFE_DASHBOARD_NOT_FOUND`)';
const WIDGET_NOT_FOUND = 'Widget not found (`LIFE_WIDGET_NOT_FOUND`)';

@ApiTags('Life ERP')
@ApiBearerAuth()
@RequireFeature('lifeErp')
@Controller('life')
export class LifeDashboardsController {
  constructor(private readonly dashboards: LifeDashboardsService) {}

  @Get('dashboards')
  @ApiOperation({ summary: 'The writer’s dashboards in their order, each with its widgets in theirs; what they show is worked out from the values' })
  @ApiResponse({ status: 200, description: 'The dashboards', type: LifeDashboardListResponseDto })
  list(@CurrentUser() user: AuthenticatedUser): Promise<LifeDashboardListResponseDto> {
    return this.dashboards.list(user.userId);
  }

  @Post('dashboards')
  @ApiOperation({ summary: 'Add a dashboard, last in the order, with its first widgets if given' })
  @ApiResponse({ status: 201, description: 'Dashboard added', type: LifeDashboardResponseDto })
  @ApiResponse({ status: 400, description: `${WIDGET_INVALID}, or the dashboard limit is reached (\`LIFE_DASHBOARD_LIMIT_REACHED\`)` })
  @ApiResponse({ status: 404, description: SUBJECT_NOT_FOUND })
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateLifeDashboardDto): Promise<LifeDashboardResponseDto> {
    return this.dashboards.create(user.userId, dto);
  }

  @Put('dashboards/order')
  @ApiOperation({ summary: 'Put the writer’s dashboards in a new order' })
  @ApiResponse({ status: 200, description: 'The dashboards in their new order', type: LifeDashboardListResponseDto })
  @ApiResponse({ status: 400, description: 'The ids are not every dashboard once (`LIFE_ORDER_INVALID`)' })
  reorder(@CurrentUser() user: AuthenticatedUser, @Body() dto: ReorderLifeItemsDto): Promise<LifeDashboardListResponseDto> {
    return this.dashboards.reorder(user.userId, dto.ids);
  }

  @Patch('dashboards/:id')
  @ApiOperation({ summary: 'Rename a dashboard' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Dashboard renamed', type: LifeDashboardResponseDto })
  @ApiResponse({ status: 404, description: DASHBOARD_NOT_FOUND })
  rename(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIntPipe) id: number, @Body() dto: UpdateLifeDashboardDto): Promise<LifeDashboardResponseDto> {
    return this.dashboards.rename(user.userId, id, dto);
  }

  @Delete('dashboards/:id')
  @ApiOperation({ summary: 'Delete a dashboard with its widgets; what they showed stays as it is' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Dashboard deleted', type: SuccessResponseDto })
  @ApiResponse({ status: 404, description: DASHBOARD_NOT_FOUND })
  delete(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIntPipe) id: number): Promise<SuccessResponseDto> {
    return this.dashboards.delete(user.userId, id);
  }

  @Post('dashboards/:id/widgets')
  @ApiOperation({ summary: 'Add a widget to a dashboard, last in its order' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 201, description: 'Widget added', type: LifeWidgetResponseDto })
  @ApiResponse({ status: 400, description: `${WIDGET_INVALID}, or the dashboard is full (\`LIFE_WIDGET_LIMIT_REACHED\`)` })
  @ApiResponse({ status: 404, description: `${DASHBOARD_NOT_FOUND}, or ${SUBJECT_NOT_FOUND}` })
  addWidget(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIntPipe) id: number, @Body() dto: CreateLifeWidgetDto): Promise<LifeWidgetResponseDto> {
    return this.dashboards.addWidget(user.userId, id, dto);
  }

  @Put('dashboards/:id/widgets/order')
  @ApiOperation({ summary: 'Put a dashboard’s widgets in a new order' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'The dashboard with its widgets in their new order', type: LifeDashboardResponseDto })
  @ApiResponse({ status: 400, description: 'The ids are not every widget of the dashboard once (`LIFE_ORDER_INVALID`)' })
  @ApiResponse({ status: 404, description: DASHBOARD_NOT_FOUND })
  reorderWidgets(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIntPipe) id: number, @Body() dto: ReorderLifeItemsDto): Promise<LifeDashboardResponseDto> {
    return this.dashboards.reorderWidgets(user.userId, id, dto.ids);
  }

  @Patch('widgets/:id')
  @ApiOperation({ summary: 'Change a widget; naming a new kind replaces what it shows' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Widget changed', type: LifeWidgetResponseDto })
  @ApiResponse({ status: 400, description: WIDGET_INVALID })
  @ApiResponse({ status: 404, description: `${WIDGET_NOT_FOUND}, or ${SUBJECT_NOT_FOUND}` })
  updateWidget(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIntPipe) id: number, @Body() dto: UpdateLifeWidgetDto): Promise<LifeWidgetResponseDto> {
    return this.dashboards.updateWidget(user.userId, id, dto);
  }

  @Delete('widgets/:id')
  @ApiOperation({ summary: 'Take a widget off its dashboard' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Widget deleted', type: SuccessResponseDto })
  @ApiResponse({ status: 404, description: WIDGET_NOT_FOUND })
  deleteWidget(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIntPipe) id: number): Promise<SuccessResponseDto> {
    return this.dashboards.deleteWidget(user.userId, id);
  }
}
