import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Delete,
  Body,
  Param,
  ParseIntPipe,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiParam } from '@nestjs/swagger';
import { DiariesService } from './diaries.service';
import { CreateDiaryDto, UpdateDiaryDto, DiaryResponseDto, ReorderDiariesDto, DeleteDiaryQueryDto, DiaryDeletionPreviewDto } from './dto';
import { SuccessResponseDto } from '@/common/dto';
import { JwtAuthGuard } from '@/modules/auth/guards';
import { CurrentUser, AuthenticatedUser } from '@/common/decorators';

@ApiTags('Diaries')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('diaries')
export class DiariesController {
  constructor(private readonly diariesService: DiariesService) {}

  @Get()
  @ApiOperation({ summary: 'Get all diaries for the current user' })
  @ApiResponse({ status: 200, description: 'List of diaries', type: [DiaryResponseDto] })
  async findAll(@CurrentUser() user: AuthenticatedUser): Promise<DiaryResponseDto[]> {
    return this.diariesService.findAll(user.userId);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new diary' })
  @ApiResponse({ status: 201, description: 'Diary created', type: DiaryResponseDto })
  @ApiResponse({ status: 403, description: 'PUBLIC_FEED_OFF: a public default while Share in the public feed is off' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 409, description: 'The writer already has a diary of this name, ignoring case' })
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateDiaryDto,
  ): Promise<DiaryResponseDto> {
    return this.diariesService.create(user.userId, dto);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update a diary' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Diary updated', type: DiaryResponseDto })
  @ApiResponse({ status: 403, description: 'PUBLIC_FEED_OFF: a public default while Share in the public feed is off' })
  @ApiResponse({ status: 404, description: 'Diary not found' })
  @ApiResponse({ status: 409, description: 'The writer already has another diary of this name, ignoring case, or a locked diary was to be made public (`CONTENT_LOCKED_PRIVATE`)' })
  async update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateDiaryDto,
  ): Promise<DiaryResponseDto> {
    return this.diariesService.update(user.userId, id, dto);
  }

  @Get(':id/deletion')
  @ApiOperation({ summary: 'Say how many of your entries deleting a diary touches, before asking what to do with them' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Your entries only in the diary, and those also in others', type: DiaryDeletionPreviewDto })
  @ApiResponse({ status: 404, description: 'Diary not found' })
  async deletionPreview(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<DiaryDeletionPreviewDto> {
    return this.diariesService.deletionPreview(user.userId, id);
  }

  @Delete(':id')
  @ApiOperation({
    summary: 'Delete a diary (each co-writer’s entries in it move to their default diary)',
    description:
      'Your entries only in it move to your default diary or go to the recycle bin, as `onlyHere` says; those also in ' +
      'other diaries stay there or go to the recycle bin, as `alsoElsewhere` says (ADR 0027).',
  })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Diary deleted', type: SuccessResponseDto })
  @ApiResponse({ status: 400, description: 'Cannot delete default diary' })
  @ApiResponse({ status: 404, description: 'Diary not found' })
  @ApiResponse({
    status: 409,
    description: 'Some of your entries are in the diary and the choice for them (`onlyHere` or `alsoElsewhere`) is missing (`DIARY_DELETE_CHOICE_REQUIRED`)',
  })
  @ApiResponse({ status: 423, description: 'The diary is locked and the request is not unlocked' })
  async delete(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Query() query: DeleteDiaryQueryDto,
  ): Promise<SuccessResponseDto> {
    return this.diariesService.delete(user.userId, id, { onlyHere: query.onlyHere, alsoElsewhere: query.alsoElsewhere });
  }

  @Patch(':id/default')
  @ApiOperation({ summary: 'Set a diary as the default' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Default diary set', type: DiaryResponseDto })
  @ApiResponse({ status: 404, description: 'Diary not found' })
  @ApiResponse({ status: 409, description: 'The diary is shared, with co-writers or invites (`SHARED_DIARY_LOCKED_OUT`)' })
  async setDefault(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<DiaryResponseDto> {
    return this.diariesService.setDefault(user.userId, id);
  }

  @Patch('reorder')
  @ApiOperation({ summary: 'Reorder diaries' })
  @ApiResponse({ status: 200, description: 'Diaries reordered', type: SuccessResponseDto })
  async reorder(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: ReorderDiariesDto,
  ): Promise<SuccessResponseDto> {
    return this.diariesService.reorder(user.userId, dto.orderedIds);
  }
}
