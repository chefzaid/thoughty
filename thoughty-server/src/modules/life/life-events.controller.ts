import { Body, Controller, Delete, Get, Param, ParseIntPipe, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { AuthenticatedUser, CurrentUser } from '@/common/decorators';
import { SuccessResponseDto } from '@/common/dto';
import { RequireFeature } from '@/common/feature-flags';
import { LifeEventListResponseDto, LifeEventResponseDto, SetLifeEventDto } from './dto';
import { LifeEventsService } from './life-events.service';

@ApiTags('Life ERP')
@ApiBearerAuth()
@RequireFeature('lifeErp')
@Controller('life/events')
export class LifeEventsController {
  constructor(private readonly events: LifeEventsService) {}

  @Get()
  @ApiOperation({ summary: 'The writer’s life events: entries marked with an area and an impact, with the entry’s day, title, first words and photos' })
  @ApiResponse({ status: 200, description: 'The life events', type: LifeEventListResponseDto })
  list(@CurrentUser() user: AuthenticatedUser): Promise<LifeEventListResponseDto> {
    return this.events.list(user.userId);
  }

  @Put(':entryId')
  @ApiOperation({ summary: 'Mark one of the writer’s entries as a life event, or change its area and impact' })
  @ApiParam({ name: 'entryId', type: Number })
  @ApiResponse({ status: 200, description: 'The entry’s mark', type: LifeEventResponseDto })
  @ApiResponse({ status: 400, description: 'The life event limit is reached (`LIFE_EVENT_LIMIT_REACHED`)' })
  @ApiResponse({ status: 404, description: 'The entry is not the writer’s or is in the recycle bin (`ENTRY_NOT_FOUND`), or the area is not theirs (`LIFE_AREA_NOT_FOUND`)' })
  set(
    @CurrentUser() user: AuthenticatedUser,
    @Param('entryId', ParseIntPipe) entryId: number,
    @Body() dto: SetLifeEventDto,
  ): Promise<LifeEventResponseDto> {
    return this.events.set(user.userId, entryId, dto);
  }

  @Delete(':entryId')
  @ApiOperation({ summary: 'Take the life event mark off an entry; the entry stays as it is' })
  @ApiParam({ name: 'entryId', type: Number })
  @ApiResponse({ status: 200, description: 'Mark taken off', type: SuccessResponseDto })
  @ApiResponse({ status: 404, description: 'The entry is no life event of the writer’s (`LIFE_EVENT_NOT_FOUND`)' })
  unset(@CurrentUser() user: AuthenticatedUser, @Param('entryId', ParseIntPipe) entryId: number): Promise<SuccessResponseDto> {
    return this.events.unset(user.userId, entryId);
  }
}
