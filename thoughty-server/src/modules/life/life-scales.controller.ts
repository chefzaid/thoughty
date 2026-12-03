import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { AuthenticatedUser, CurrentUser } from '@/common/decorators';
import { SuccessResponseDto } from '@/common/dto';
import { RequireFeature } from '@/common/feature-flags';
import { CreateLifeScaleDto, LifeScaleListResponseDto, LifeScaleResponseDto, UpdateLifeScaleDto } from './dto';
import { LifeScalesService } from './life-scales.service';

const SCALE_NOT_FOUND = 'Scale not found (`LIFE_SCALE_NOT_FOUND`)';
const SCALE_INVALID = 'A scale that is not whole, upside down or wider than 100 steps, or words off it (`LIFE_METRIC_SCALE_INVALID`)';

@ApiTags('Life ERP')
@ApiBearerAuth()
@RequireFeature('lifeErp')
@Controller('life/scales')
export class LifeScalesController {
  constructor(private readonly scales: LifeScalesService) {}

  @Get()
  @ApiOperation({ summary: 'The writer’s scale presets, by name' })
  @ApiResponse({ status: 200, description: 'The scale presets', type: LifeScaleListResponseDto })
  list(@CurrentUser() user: AuthenticatedUser): Promise<LifeScaleListResponseDto> {
    return this.scales.list(user.userId);
  }

  @Post()
  @ApiOperation({ summary: 'Add a scale preset that ratings can share' })
  @ApiResponse({ status: 201, description: 'Scale added', type: LifeScaleResponseDto })
  @ApiResponse({ status: 400, description: `${SCALE_INVALID}, or the scale limit is reached (\`LIFE_SCALE_LIMIT_REACHED\`)` })
  @ApiResponse({ status: 409, description: 'A scale with this name already exists (`LIFE_SCALE_NAME_TAKEN`)' })
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateLifeScaleDto): Promise<LifeScaleResponseDto> {
    return this.scales.create(user.userId, dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Change a scale preset, and every rating that uses it' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Scale changed', type: LifeScaleResponseDto })
  @ApiResponse({ status: 400, description: SCALE_INVALID })
  @ApiResponse({ status: 404, description: SCALE_NOT_FOUND })
  @ApiResponse({
    status: 409,
    description: 'A scale with this name already exists (`LIFE_SCALE_NAME_TAKEN`), or a value of a rating that uses it falls outside the new scale (`LIFE_METRIC_VALUES_OUT_OF_RANGE`)',
  })
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateLifeScaleDto,
  ): Promise<LifeScaleResponseDto> {
    return this.scales.update(user.userId, id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a scale preset; its ratings keep its scale and words as their own' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Scale deleted', type: SuccessResponseDto })
  @ApiResponse({ status: 404, description: SCALE_NOT_FOUND })
  delete(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIntPipe) id: number): Promise<SuccessResponseDto> {
    return this.scales.delete(user.userId, id);
  }
}
