import { Body, Controller, Get, Param, ParseIntPipe, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { AuthenticatedUser, CurrentUser } from '@/common/decorators';
import { RequireFeature } from '@/common/feature-flags';
import { LifeOutlookListResponseDto, LifeOutlookSetResponseDto, SetLifeOutlookDto } from './dto';
import { LifeOutlooksService } from './life-outlooks.service';

@ApiTags('Life ERP')
@ApiBearerAuth()
@RequireFeature('lifeErp')
@Controller('life/outlooks')
export class LifeOutlooksController {
  constructor(private readonly outlooks: LifeOutlooksService) {}

  @Get()
  @ApiOperation({ summary: 'The writer’s year outlooks: for each year, the score hoped for and the intentions, per area and for their life as a whole' })
  @ApiResponse({ status: 200, description: 'The year outlooks', type: LifeOutlookListResponseDto })
  list(@CurrentUser() user: AuthenticatedUser): Promise<LifeOutlookListResponseDto> {
    return this.outlooks.list(user.userId);
  }

  @Put(':year')
  @ApiOperation({ summary: 'Write a year’s outlook for one of the writer’s areas or their life as a whole; without a hope or an intention it is taken away' })
  @ApiParam({ name: 'year', type: Number, example: 2026 })
  @ApiResponse({ status: 200, description: 'The outlook as kept, or null once taken away', type: LifeOutlookSetResponseDto })
  @ApiResponse({ status: 400, description: 'The year is not from 1900 to 2100 (`LIFE_PERIOD_INVALID`), or the outlook limit is reached (`LIFE_OUTLOOK_LIMIT_REACHED`)' })
  @ApiResponse({ status: 404, description: 'The area is not the writer’s (`LIFE_AREA_NOT_FOUND`)' })
  set(
    @CurrentUser() user: AuthenticatedUser,
    @Param('year', ParseIntPipe) year: number,
    @Body() dto: SetLifeOutlookDto,
  ): Promise<LifeOutlookSetResponseDto> {
    return this.outlooks.set(user.userId, year, dto);
  }
}
