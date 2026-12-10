import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AuthenticatedUser, CurrentUser } from '@/common/decorators';
import { SuccessResponseDto } from '@/common/dto';
import { RequireFeature } from '@/common/feature-flags';
import { RATE_LIMITS, throttleDefault } from '@/common/rate-limit.constants';
import {
  CreateLifeMetricDto,
  LifeAreaDetailResponseDto,
  LifeInputsResponseDto,
  LifeMetricResponseDto,
  LifeMetricSuccessionResponseDto,
  LifeValueListResponseDto,
  LifeValueResponseDto,
  LifeValuesResponseDto,
  ReorderLifeItemsDto,
  SetLifeValueDto,
  SetLifeValuesDto,
  SucceedLifeMetricDto,
  UpdateLifeMetricDto,
} from './dto';
import { LifeLogsService } from './life-logs.service';
import { LifeMetricsService } from './life-metrics.service';
import { LifeValueBatchService } from './life-value-batch';
import { LifeValuesService } from './life-values.service';

const AREA_NOT_FOUND = 'Life area not found (`LIFE_AREA_NOT_FOUND`)';
const METRIC_NOT_FOUND = 'Metric not found (`LIFE_METRIC_NOT_FOUND`)';
const DATES_INVALID = 'dates that end before they start or fall outside 1900 to 2100 (`LIFE_DATES_INVALID`)';
const DATE_LINKS_NOT_FOUND = 'a sub-area of another area (`LIFE_SUB_AREA_NOT_FOUND`), or another writer’s scale (`LIFE_SCALE_NOT_FOUND`), life era (`LIFE_ERA_NOT_FOUND`) or log (`LIFE_LOG_NOT_FOUND`)';
const FORMULA_INVALID = 'a formula that cannot be read or reads what it may not (`LIFE_FORMULA_INVALID`) or itself through other formulas (`LIFE_FORMULA_LOOP`), '
  + 'a log metric without a log, or summing a field of another log or type (`LIFE_LOG_FEED_INVALID`)';
const PERIOD = { name: 'period', type: String, example: '2026-03', description: '`YYYY-MM` for a monthly metric, `YYYY` for a yearly one, 1900 to 2100' };

@ApiTags('Life ERP')
@ApiBearerAuth()
@RequireFeature('lifeErp')
@Controller('life')
export class LifeMetricsController {
  constructor(
    private readonly metrics: LifeMetricsService,
    private readonly values: LifeValuesService,
    private readonly logs: LifeLogsService,
    private readonly batch: LifeValueBatchService,
  ) {}

  @Get('inputs')
  @ApiOperation({ summary: 'Every metric and log of every area, for formulas and log metrics to read across areas' })
  @ApiResponse({ status: 200, description: 'The metrics and logs', type: LifeInputsResponseDto })
  async inputs(@CurrentUser() user: AuthenticatedUser): Promise<LifeInputsResponseDto> {
    return { metrics: await this.metrics.listAll(user.userId), logs: await this.logs.listAll(user.userId) };
  }

  @Post('areas/:id/metrics')
  @ApiOperation({ summary: 'Add a metric to an area, last in its order' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 201, description: 'Metric added', type: LifeMetricResponseDto })
  @ApiResponse({ status: 400, description: `Invalid metric or scale (\`LIFE_METRIC_SCALE_INVALID\`), ${DATES_INVALID}, ${FORMULA_INVALID}, or the metric limit is reached (\`LIFE_METRIC_LIMIT_REACHED\`)` })
  @ApiResponse({ status: 404, description: `${AREA_NOT_FOUND}, or ${DATE_LINKS_NOT_FOUND}` })
  @ApiResponse({ status: 409, description: 'A metric with this name already exists in the area (`LIFE_METRIC_NAME_TAKEN`)' })
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreateLifeMetricDto,
  ): Promise<LifeMetricResponseDto> {
    return this.metrics.create(user.userId, id, dto);
  }

  @Put('areas/:id/metrics/order')
  @ApiOperation({ summary: 'Put an area’s metrics in a new order' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'The area with its metrics in their new order', type: LifeAreaDetailResponseDto })
  @ApiResponse({ status: 400, description: 'The ids are not every metric of the area once (`LIFE_ORDER_INVALID`)' })
  @ApiResponse({ status: 404, description: AREA_NOT_FOUND })
  reorder(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ReorderLifeItemsDto,
  ): Promise<LifeAreaDetailResponseDto> {
    return this.metrics.reorder(user.userId, id, dto.ids);
  }

  @Get('areas/:id/values')
  @ApiOperation({
    summary: 'Every value of an area’s metrics, with those of the other areas’ metrics its formulas read (directly or through other formulas)',
  })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'The values', type: LifeValueListResponseDto })
  @ApiResponse({ status: 404, description: AREA_NOT_FOUND })
  listValues(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIntPipe) id: number): Promise<LifeValueListResponseDto> {
    return this.values.list(user.userId, id);
  }

  @Patch('metrics/:id')
  @ApiOperation({ summary: 'Change a metric, or archive it keeping its values' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Metric changed', type: LifeMetricResponseDto })
  @ApiResponse({ status: 400, description: `Invalid metric or scale (\`LIFE_METRIC_SCALE_INVALID\`), ${DATES_INVALID}, or ${FORMULA_INVALID}` })
  @ApiResponse({ status: 404, description: `${METRIC_NOT_FOUND}, or ${DATE_LINKS_NOT_FOUND}` })
  @ApiResponse({
    status: 409,
    description: 'A metric with this name already exists in the area (`LIFE_METRIC_NAME_TAKEN`), its values forbid a new type or frequency (`LIFE_METRIC_HAS_VALUES`), '
      + 'some fall outside the new range (`LIFE_METRIC_VALUES_OUT_OF_RANGE`), or a formula reads it, which keeps its type, frequency and roll-up (`LIFE_METRIC_USED_IN_FORMULA`)',
  })
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateLifeMetricDto,
  ): Promise<LifeMetricResponseDto> {
    return this.metrics.update(user.userId, id, dto);
  }

  @Post('metrics/:id/successor')
  @ApiOperation({ summary: 'Redefine a metric as a new one that succeeds it, keeping the old one archived with its values' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 201, description: 'The metric succeeded and its successor', type: LifeMetricSuccessionResponseDto })
  @ApiResponse({ status: 400, description: `Invalid metric or scale (\`LIFE_METRIC_SCALE_INVALID\`), ${DATES_INVALID} or not after the metric’s own start, ${FORMULA_INVALID}, or the metric limit is reached (\`LIFE_METRIC_LIMIT_REACHED\`)` })
  @ApiResponse({ status: 404, description: `${METRIC_NOT_FOUND}, or ${DATE_LINKS_NOT_FOUND}` })
  @ApiResponse({
    status: 409,
    description: 'The metric is archived (`LIFE_METRIC_ARCHIVED`) or already has a successor (`LIFE_METRIC_SUCCEEDED`), or another tracked metric has this name (`LIFE_METRIC_NAME_TAKEN`)',
  })
  succeed(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: SucceedLifeMetricDto,
  ): Promise<LifeMetricSuccessionResponseDto> {
    return this.metrics.succeed(user.userId, id, dto);
  }

  @Delete('metrics/:id')
  @ApiOperation({ summary: 'Delete a metric with its values' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Metric deleted', type: SuccessResponseDto })
  @ApiResponse({ status: 404, description: METRIC_NOT_FOUND })
  @ApiResponse({ status: 409, description: 'A formula reads the metric (`LIFE_METRIC_USED_IN_FORMULA`)' })
  delete(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIntPipe) id: number): Promise<SuccessResponseDto> {
    return this.metrics.delete(user.userId, id);
  }

  @Put('values')
  @Throttle(throttleDefault(RATE_LIMITS.importWrite))
  @ApiOperation({
    summary: 'Record several periods of your metrics at once: a pasted block, a fill, or part of a spreadsheet import',
    description: 'Each cell is checked as one period’s value is; a refused cell is listed with its code and the others are recorded, '
      + 'in one transaction, each with what it held before so the change can be taken back. A cell with no value, text or not applicable '
      + 'leaves its period without data. Counted with app-import batches (`importWrite`).',
  })
  @ApiResponse({ status: 200, description: 'The periods recorded, with what each held before, and those refused', type: LifeValuesResponseDto })
  @ApiResponse({ status: 400, description: 'No cell, more than 200, or a cell that is not well formed (`VALIDATION_FAILED`)' })
  setValues(@CurrentUser() user: AuthenticatedUser, @Body() dto: SetLifeValuesDto): Promise<LifeValuesResponseDto> {
    return this.batch.setMany(user.userId, dto);
  }

  @Put('metrics/:id/values/:period')
  @ApiOperation({ summary: 'Record a period’s value: a number (zero included) or not applicable' })
  @ApiParam({ name: 'id', type: Number })
  @ApiParam(PERIOD)
  @ApiResponse({ status: 200, description: 'The value recorded', type: LifeValueResponseDto })
  @ApiResponse({ status: 400, description: 'A period of another shape (`LIFE_PERIOD_INVALID`) or a value off the scale or range (`LIFE_VALUE_OUT_OF_RANGE`)' })
  @ApiResponse({ status: 404, description: METRIC_NOT_FOUND })
  @ApiResponse({ status: 409, description: 'The metric is archived (`LIFE_METRIC_ARCHIVED`), a formula calculated from others (`LIFE_FORMULA_CALCULATED`), for a counter a period with entries (`LIFE_COUNTER_COUNTED`), for a mood metric a period with entries with a mood (`LIFE_MOOD_RECORDED`), or for a log metric a period its log feeds (`LIFE_LOG_FED`)' })
  setValue(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Param('period') period: string,
    @Body() dto: SetLifeValueDto,
  ): Promise<LifeValueResponseDto> {
    return this.values.set(user.userId, id, period, dto);
  }

  @Delete('metrics/:id/values/:period')
  @ApiOperation({ summary: 'Leave a period without data' })
  @ApiParam({ name: 'id', type: Number })
  @ApiParam(PERIOD)
  @ApiResponse({ status: 200, description: 'The period has no data', type: SuccessResponseDto })
  @ApiResponse({ status: 400, description: 'A period of another shape (`LIFE_PERIOD_INVALID`)' })
  @ApiResponse({ status: 404, description: METRIC_NOT_FOUND })
  @ApiResponse({ status: 409, description: 'The metric is archived (`LIFE_METRIC_ARCHIVED`) or a formula calculated from others (`LIFE_FORMULA_CALCULATED`)' })
  clearValue(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Param('period') period: string,
  ): Promise<SuccessResponseDto> {
    return this.values.clear(user.userId, id, period);
  }
}
