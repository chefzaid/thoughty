import { Body, Controller, Get, HttpCode, HttpStatus, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { AuthenticatedUser, CurrentUser } from '@/common/decorators';
import { RequireFeature } from '@/common/feature-flags';
import {
  ApplyLifeTemplateDto,
  LifeTemplateAddedDto,
  LifeTemplateApplyResponseDto,
  LifeTemplateListResponseDto,
  LifeTemplatesQueryDto,
  LifeTemplateUndoResponseDto,
} from './dto';
import { LifeTemplatesService } from './life-templates.service';

@ApiTags('Life ERP')
@ApiBearerAuth()
@RequireFeature('lifeErp')
@Controller('life/templates')
export class LifeTemplatesController {
  constructor(private readonly templates: LifeTemplatesService) {}

  @Get()
  @ApiOperation({ summary: 'The setup templates: ready-made areas and metrics, and the templates that choose among them' })
  @ApiResponse({ status: 200, description: 'The catalogue, in the language asked for', type: LifeTemplateListResponseDto })
  list(@Query() { language }: LifeTemplatesQueryDto): LifeTemplateListResponseDto {
    return this.templates.list(language);
  }

  @Post('apply')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Add the chosen areas and metrics, merging by name: what the writer already has is kept as it is' })
  @ApiResponse({ status: 200, description: 'What was created, to take back with `undo`', type: LifeTemplateApplyResponseDto })
  @ApiResponse({ status: 400, description: 'An area or metric not in the templates (`LIFE_TEMPLATE_UNKNOWN`), or a limit would be passed (`LIFE_AREA_LIMIT_REACHED`, `LIFE_SUB_AREA_LIMIT_REACHED`, `LIFE_METRIC_LIMIT_REACHED`)' })
  apply(@CurrentUser() user: AuthenticatedUser, @Body() dto: ApplyLifeTemplateDto): Promise<LifeTemplateApplyResponseDto> {
    return this.templates.apply(user.userId, dto);
  }

  @Post('undo')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Take back what applying a template created, keeping anything that holds values or metrics since' })
  @ApiResponse({ status: 200, description: 'What was removed and kept', type: LifeTemplateUndoResponseDto })
  undo(@CurrentUser() user: AuthenticatedUser, @Body() dto: LifeTemplateAddedDto): Promise<LifeTemplateUndoResponseDto> {
    return this.templates.undo(user.userId, dto);
  }
}
