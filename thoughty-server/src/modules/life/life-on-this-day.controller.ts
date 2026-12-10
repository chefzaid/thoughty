import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { AuthenticatedUser, CurrentUser } from '@/common/decorators';
import { RequireFeature } from '@/common/feature-flags';
import { writersDayOr } from '@/common/utils/writers-day.util';
import { LifeOnThisDayQueryDto, LifeOnThisDayResponseDto } from './dto';
import { LifeOnThisDayService } from './life-on-this-day.service';

@ApiTags('Life ERP')
@ApiBearerAuth()
@RequireFeature('lifeErp')
@Controller('life/on-this-day')
export class LifeOnThisDayController {
  constructor(private readonly onThisDay: LifeOnThisDayService) {}

  @Get()
  @ApiOperation({ summary: 'The writer’s log items that were happening on this month and day in earlier years, for Highlights' })
  @ApiResponse({ status: 200, description: 'The items, the most recent first', type: LifeOnThisDayResponseDto })
  @ApiResponse({ status: 400, description: 'A day that is not the writer’s' })
  items(@CurrentUser() user: AuthenticatedUser, @Query() query: LifeOnThisDayQueryDto): Promise<LifeOnThisDayResponseDto> {
    return this.onThisDay.items(user.userId, writersDayOr(query.today));
  }
}
