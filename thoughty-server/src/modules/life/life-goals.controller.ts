import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { AuthenticatedUser, CurrentUser } from '@/common/decorators';
import { SuccessResponseDto } from '@/common/dto';
import { RequireFeature } from '@/common/feature-flags';
import { CreateLifeGoalDto, LifeGoalListResponseDto, LifeGoalResponseDto, UpdateLifeGoalDto } from './dto';
import { LifeGoalsService } from './life-goals.service';

const GOAL_INVALID = 'A goal measuring both or neither of a metric and a log, a metric holding no numbers or tracked less often than the span, '
  + 'periods counted against a metric without a target, a log’s field missing or not a number, amount or rating (`LIFE_GOAL_INVALID`), '
  + 'or days missing or upside down for a goal between two days (`LIFE_DATES_INVALID`)';
const SUBJECT_NOT_FOUND = 'The metric, log or field is not yours (`LIFE_METRIC_NOT_FOUND`, `LIFE_LOG_NOT_FOUND`, `LIFE_LOG_FIELD_NOT_FOUND`)';

@ApiTags('Life ERP')
@ApiBearerAuth()
@RequireFeature('lifeErp')
@Controller('life/goals')
export class LifeGoalsController {
  constructor(private readonly goals: LifeGoalsService) {}

  @Get()
  @ApiOperation({ summary: 'The writer’s goals on their metrics and logs, in the order they were set; their progress is worked out from the values' })
  @ApiResponse({ status: 200, description: 'The goals', type: LifeGoalListResponseDto })
  list(@CurrentUser() user: AuthenticatedUser): Promise<LifeGoalListResponseDto> {
    return this.goals.list(user.userId);
  }

  @Post()
  @ApiOperation({ summary: 'Set a goal on a metric or a log: an average, a total or a count to reach or stay within over a span' })
  @ApiResponse({ status: 201, description: 'Goal set', type: LifeGoalResponseDto })
  @ApiResponse({ status: 400, description: `${GOAL_INVALID}, or the goal limit is reached (\`LIFE_GOAL_LIMIT_REACHED\`)` })
  @ApiResponse({ status: 404, description: SUBJECT_NOT_FOUND })
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateLifeGoalDto): Promise<LifeGoalResponseDto> {
    return this.goals.create(user.userId, dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Change a goal; naming a metric or a log replaces what it measures' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Goal changed', type: LifeGoalResponseDto })
  @ApiResponse({ status: 400, description: GOAL_INVALID })
  @ApiResponse({ status: 404, description: `Goal not found (\`LIFE_GOAL_NOT_FOUND\`), or ${SUBJECT_NOT_FOUND}` })
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateLifeGoalDto,
  ): Promise<LifeGoalResponseDto> {
    return this.goals.update(user.userId, id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Let a goal go; what it measured stays as it is' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Goal deleted', type: SuccessResponseDto })
  @ApiResponse({ status: 404, description: 'Goal not found (`LIFE_GOAL_NOT_FOUND`)' })
  delete(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIntPipe) id: number): Promise<SuccessResponseDto> {
    return this.goals.delete(user.userId, id);
  }
}
