import { Body, Controller, Delete, Get, Param, ParseIntPipe, Put, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AuthenticatedUser, CurrentUser, RATE_LIMITS, throttleDefault } from '@/common';
import { AdminGuard } from '@/modules/moderation/admin.guard';
import { AI_TASKS } from '@/modules/ai/ai-tasks';
import { AdminAiAccessService } from './admin-ai-access.service';
import { AdminAiModelsService } from './admin-ai-models.service';
import { AdminAiUsageService } from './admin-ai-usage.service';
import {
  AdminAiUsageQueryDto,
  AdminAiUsageResponseDto,
  AiAccessChangeDto,
  AiDisabledWritersResponseDto,
  AiTaskModelDto,
  AiTaskModelsResponseDto,
  AiTaskParamsDto,
  AiWriterDto,
  AiWriterLookupQueryDto,
  SetAiAccessDto,
  SetAiModelDto,
} from './dto';

const ADMIN_ONLY = { status: 403, description: 'Only an admin can do this (`ADMIN_ONLY`)' } as const;
const TASK_PARAM = { name: 'task', enum: AI_TASKS } as const;

/**
 * The Admin area's AI pages: each task's model, AI usage, and AI access per writer. Every route needs an admin
 * (`AdminGuard`, which reads `users.is_admin` on each request); everyone else gets `403 ADMIN_ONLY`.
 */
@ApiTags('Admin')
@ApiBearerAuth()
@UseGuards(AdminGuard)
@Controller('admin/ai')
export class AdminAiController {
  constructor(
    private readonly models: AdminAiModelsService,
    private readonly usage: AdminAiUsageService,
    private readonly access: AdminAiAccessService,
  ) {}

  @Get('models')
  @ApiOperation({
    summary: 'List the AI tasks with the model each runs with and where it comes from (admins only)',
    description:
      'For a writer who chose no model of their own: the admin override, else the environment variable, else the built-in model.',
  })
  @ApiResponse({ status: 200, description: 'Every AI task', type: AiTaskModelsResponseDto })
  @ApiResponse(ADMIN_ONLY)
  listModels(): Promise<AiTaskModelsResponseDto> {
    return this.models.list();
  }

  @Put('models/:task')
  @Throttle(throttleDefault(RATE_LIMITS.adminWrite))
  @ApiParam(TASK_PARAM)
  @ApiOperation({
    summary: 'Set the model an AI task runs with (admins only)',
    description:
      'Only the shape of the id is checked (OpenRouter is not asked). Logged with the admin and the model before; every server uses it within the cache time.',
  })
  @ApiResponse({ status: 200, description: 'The task with its new model', type: AiTaskModelDto })
  @ApiResponse({ status: 400, description: 'No such task, or not an OpenRouter model id (`VALIDATION_FAILED`)' })
  @ApiResponse(ADMIN_ONLY)
  setModel(
    @CurrentUser() user: AuthenticatedUser,
    @Param() { task }: AiTaskParamsDto,
    @Body() { model }: SetAiModelDto,
  ): Promise<AiTaskModelDto> {
    return this.models.set(user.userId, task, model);
  }

  @Delete('models/:task')
  @Throttle(throttleDefault(RATE_LIMITS.adminWrite))
  @ApiParam(TASK_PARAM)
  @ApiOperation({ summary: 'Clear the override of an AI task, back to the environment’s model (admins only)' })
  @ApiResponse({ status: 200, description: 'The task with its environment model', type: AiTaskModelDto })
  @ApiResponse({ status: 400, description: 'No such task (`VALIDATION_FAILED`)' })
  @ApiResponse(ADMIN_ONLY)
  @ApiResponse({ status: 409, description: 'The task has no override (`ADMIN_AI_MODEL_NOT_OVERRIDDEN`)' })
  clearModel(@CurrentUser() user: AuthenticatedUser, @Param() { task }: AiTaskParamsDto): Promise<AiTaskModelDto> {
    return this.models.clear(user.userId, task);
  }

  @Get('usage')
  @ApiOperation({
    summary: 'AI calls, tokens and cost over the last 7, 30 or 90 days (admins only)',
    description: 'Per model, per key, and the 20 writers who used the most tokens, by name and id only.',
  })
  @ApiResponse({ status: 200, description: 'The usage report', type: AdminAiUsageResponseDto })
  @ApiResponse({ status: 400, description: 'A period other than 7, 30 or 90 days (`VALIDATION_FAILED`)' })
  @ApiResponse(ADMIN_ONLY)
  getUsage(@Query() { days }: AdminAiUsageQueryDto): Promise<AdminAiUsageResponseDto> {
    return this.usage.report(days ?? 30);
  }

  @Get('access')
  @ApiOperation({ summary: 'List the writers an admin turned AI off for (admins only)' })
  @ApiResponse({ status: 200, description: 'The writers with AI off', type: AiDisabledWritersResponseDto })
  @ApiResponse(ADMIN_ONLY)
  listDisabled(): Promise<AiDisabledWritersResponseDto> {
    return this.access.listDisabled();
  }

  @Get('access/writer')
  @ApiOperation({ summary: 'Find a writer by username or id, with their AI access (admins only)' })
  @ApiResponse({ status: 200, description: 'The writer', type: AiWriterDto })
  @ApiResponse({ status: 400, description: 'Nothing to look for (`VALIDATION_FAILED`)' })
  @ApiResponse(ADMIN_ONLY)
  @ApiResponse({ status: 404, description: 'No such writer (`ADMIN_WRITER_NOT_FOUND`)' })
  lookupWriter(@Query() { writer }: AiWriterLookupQueryDto): Promise<AiWriterDto> {
    return this.access.lookup(writer);
  }

  @Put('access/:writerId')
  @Throttle(throttleDefault(RATE_LIMITS.adminWrite))
  @ApiOperation({
    summary: 'Turn AI off for a writer, or back on, with a note (admins only)',
    description:
      'Applies at once to every AI request of the writer (refused with `403 AI_ACCESS_DISABLED`) and to auto-tagging on save. Logged with the admin and the note; the writer is told in their notifications, never by whom or why.',
  })
  @ApiResponse({ status: 200, description: 'AI is now off, or on, for the writer', type: AiAccessChangeDto })
  @ApiResponse({ status: 400, description: 'No note, or one over 500 characters (`VALIDATION_FAILED`)' })
  @ApiResponse(ADMIN_ONLY)
  @ApiResponse({ status: 404, description: 'No such writer (`ADMIN_WRITER_NOT_FOUND`)' })
  @ApiResponse({ status: 409, description: 'AI is already so for the writer (`ADMIN_AI_ACCESS_UNCHANGED`)' })
  setAccess(
    @CurrentUser() user: AuthenticatedUser,
    @Param('writerId', ParseIntPipe) writerId: number,
    @Body() dto: SetAiAccessDto,
  ): Promise<AiAccessChangeDto> {
    return this.access.set(user.userId, writerId, dto);
  }
}
