import { Body, Controller, Get, HttpCode, HttpStatus, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { AuthenticatedUser, CurrentUser } from '@/common/decorators';
import { RequireFeature } from '@/common/feature-flags';
import {
  AddLifeReadyLogDto,
  ApplyLifeTemplateDto,
  LifeTemplateAddedDto,
  LifeTemplateFileDto,
  LifeTemplateFileQueryDto,
  LifeTemplateApplyResponseDto,
  LifeTemplateListResponseDto,
  LifeTemplatesQueryDto,
  LifeTemplateUndoResponseDto,
} from './dto';
import { LifeTemplateFileService } from './life-template-file.service';
import { LifeTemplatesService } from './life-templates.service';

@ApiTags('Life ERP')
@ApiBearerAuth()
@RequireFeature('lifeErp')
@Controller('life/templates')
export class LifeTemplatesController {
  constructor(
    private readonly templates: LifeTemplatesService,
    private readonly files: LifeTemplateFileService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'The setup templates: ready-made areas and metrics, and the templates that choose among them' })
  @ApiResponse({ status: 200, description: 'The catalogue, in the language asked for, its amounts in the writer\'s currency (`lifeCurrency`) when they chose one', type: LifeTemplateListResponseDto })
  list(@CurrentUser() user: AuthenticatedUser, @Query() { language }: LifeTemplatesQueryDto): Promise<LifeTemplateListResponseDto> {
    return this.templates.listFor(user.userId, language);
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

  @Get('file')
  @ApiOperation({ summary: 'One of the writer’s logs, one area, or every tracked area, as a template file: by name, without values or items' })
  @ApiResponse({ status: 200, description: 'The template file', type: LifeTemplateFileDto })
  @ApiResponse({ status: 404, description: 'The area (`LIFE_AREA_NOT_FOUND`) or log (`LIFE_LOG_NOT_FOUND`) is not the writer’s' })
  exportFile(@CurrentUser() user: AuthenticatedUser, @Query() { areaId, logId }: LifeTemplateFileQueryDto): Promise<LifeTemplateFileDto> {
    return this.files.exportFile(user.userId, areaId, logId);
  }

  @Post('file')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Add a template file’s areas, metrics and logs, merging by name as applying a template does' })
  @ApiResponse({ status: 200, description: 'What was created, to take back with `undo`', type: LifeTemplateApplyResponseDto })
  @ApiResponse({ status: 400, description: 'Not a template file, an invalid metric, field or formula, or a limit would be passed (`LIFE_AREA_LIMIT_REACHED`, `LIFE_SUB_AREA_LIMIT_REACHED`, `LIFE_METRIC_LIMIT_REACHED`, `LIFE_LOG_LIMIT_REACHED`)' })
  importFile(@CurrentUser() user: AuthenticatedUser, @Body() file: LifeTemplateFileDto): Promise<LifeTemplateApplyResponseDto> {
    return this.files.importFile(user.userId, file);
  }

  @Post('ready-log')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Add a ready-made log with its fields to one of the writer’s areas, keeping a log of that name it already has' })
  @ApiResponse({ status: 200, description: 'What was created, to take back with `undo`', type: LifeTemplateApplyResponseDto })
  @ApiResponse({ status: 400, description: 'No ready-made log of this key (`LIFE_TEMPLATE_UNKNOWN`), or the area’s log limit is reached (`LIFE_LOG_LIMIT_REACHED`)' })
  @ApiResponse({ status: 404, description: 'The area is not the writer’s (`LIFE_AREA_NOT_FOUND`)' })
  addReadyLog(@CurrentUser() user: AuthenticatedUser, @Body() dto: AddLifeReadyLogDto): Promise<LifeTemplateApplyResponseDto> {
    return this.templates.addReadyLog(user.userId, dto);
  }
}
