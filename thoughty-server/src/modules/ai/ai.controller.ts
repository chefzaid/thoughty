import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { CurrentUser, AuthenticatedUser } from '@/common/decorators';
import { JwtAuthGuard } from '@/modules/auth/guards';
import { AiService } from './ai.service';
import { SuggestTagsDto, SuggestTagsResponseDto } from './dto/suggest-tags.dto';
import { FixWritingDto, FixWritingResponseDto } from './dto/fix-writing.dto';
import { AiModelDto } from './dto/ai-model.dto';
import { ChatDto, ChatHistoryResponseDto, ChatResponseDto } from './dto/chat.dto';
import { EntrySummaryResponseDto, SummarizeEntryDto } from './dto/summarize-entry.dto';
import { GenerateInspirationDto, InspirationResponseDto } from './dto/inspiration.dto';
import { AiDuplicateService } from './ai-duplicate.service';
import {
  DuplicateEntryScanResponseDto,
  FindDuplicateEntriesDto,
} from './dto/duplicate-entries.dto';
import { AiSemanticSearchService } from './ai-semantic-search.service';
import { SemanticSearchDto, SemanticSearchResponseDto } from './dto/semantic-search.dto';
import { AiCredentialsService } from './ai-credentials.service';
import {
  OpenRouterCredentialStatusDto,
  OpenRouterUsageDashboardDto,
  SaveOpenRouterCredentialDto,
} from './dto/openrouter-credentials.dto';
import { AiJournalRetagService } from './ai-journal-retag.service';
import { AiDiaryGateService } from './ai-diary-gate.service';
import { AiLifeSetupService } from './ai-life-setup.service';
import {
  SuggestLifeSetupDto,
  SuggestLifeSetupResponseDto,
} from './dto/suggest-life-setup.dto';
import {
  ApplyJournalRetagDto,
  ApplyJournalRetagResponseDto,
  JournalRetagPlanResponseDto,
} from './dto/journal-retag.dto';
import { RequireFeature } from '@/common/feature-flags';

@ApiTags('AI')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('ai')
export class AiController {
  constructor(
    private readonly aiService: AiService,
    private readonly aiDuplicateService: AiDuplicateService,
    private readonly aiSemanticSearchService: AiSemanticSearchService,
    private readonly aiCredentialsService: AiCredentialsService,
    private readonly aiJournalRetagService: AiJournalRetagService,
    private readonly aiDiaryGate: AiDiaryGateService,
    private readonly aiLifeSetupService: AiLifeSetupService,
  ) {}

  @Get('models')
  @RequireFeature('ai')
  @ApiOperation({ summary: 'List available OpenRouter models' })
  @ApiResponse({ status: 200, description: 'List of available models', type: [AiModelDto] })
  async listModels(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<AiModelDto[]> {
    return this.aiService.listModels(user.userId);
  }

  @Get('credentials')
  @ApiOperation({ summary: 'Get personal OpenRouter credential status' })
  @ApiResponse({
    status: 200,
    description: 'Personal OpenRouter credential status',
    type: OpenRouterCredentialStatusDto,
  })
  getCredentialStatus(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<OpenRouterCredentialStatusDto> {
    return this.aiCredentialsService.getStatus(user.userId);
  }

  @Put('credentials')
  @RequireFeature('ai')
  @ApiOperation({ summary: 'Validate and store a personal OpenRouter API key' })
  @ApiResponse({
    status: 200,
    description: 'Personal OpenRouter credential validated and stored',
    type: OpenRouterCredentialStatusDto,
  })
  saveCredential(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: SaveOpenRouterCredentialDto,
  ): Promise<OpenRouterCredentialStatusDto> {
    return this.aiCredentialsService.save(user.userId, dto.apiKey);
  }

  @Delete('credentials')
  @ApiOperation({ summary: 'Remove the personal OpenRouter API key' })
  @ApiResponse({
    status: 200,
    description: 'Personal OpenRouter credential removed',
    type: OpenRouterCredentialStatusDto,
  })
  removeCredential(@CurrentUser() user: AuthenticatedUser): Promise<OpenRouterCredentialStatusDto> {
    return this.aiCredentialsService.remove(user.userId);
  }

  @Get('usage')
  @RequireFeature('ai')
  @ApiOperation({ summary: 'Get personal OpenRouter token and cost usage' })
  @ApiResponse({
    status: 200,
    description: 'Personal token and cost usage',
    type: OpenRouterUsageDashboardDto,
  })
  getUsage(@CurrentUser() user: AuthenticatedUser): Promise<OpenRouterUsageDashboardDto> {
    return this.aiCredentialsService.getUsage(user.userId);
  }

  @Post('suggest-tags')
  @RequireFeature('ai')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Suggest tags for journal content using OpenRouter' })
  @ApiResponse({ status: 200, description: 'Suggested tags returned successfully', type: SuggestTagsResponseDto })
  @ApiResponse({
    status: 403,
    description:
      'The named diary has AI off (`DIARY_AI_OFF`), uses only the writer’s own model (`DIARY_AI_LOCAL`), or asks each ' +
      'time and `aiConsent` is not true (`DIARY_AI_CONSENT_REQUIRED`)',
  })
  @ApiResponse({ status: 404, description: 'The named diary is not the writer’s (`DIARY_NOT_FOUND`)' })
  async suggestTags(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: SuggestTagsDto,
  ): Promise<SuggestTagsResponseDto> {
    await this.aiDiaryGate.assertTextAiAllowed(user.userId, dto.diaryId, dto.aiConsent);
    return this.aiService.suggestTags(user.userId, dto);
  }

  @Post('fix-writing')
  @RequireFeature('ai')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Fix grammar, spelling, and style in journal content using OpenRouter' })
  @ApiResponse({ status: 200, description: 'Corrected content returned successfully', type: FixWritingResponseDto })
  @ApiResponse({
    status: 403,
    description:
      'The named diary has AI off (`DIARY_AI_OFF`), uses only the writer’s own model (`DIARY_AI_LOCAL`), or asks each ' +
      'time and `aiConsent` is not true (`DIARY_AI_CONSENT_REQUIRED`)',
  })
  @ApiResponse({ status: 404, description: 'The named diary is not the writer’s (`DIARY_NOT_FOUND`)' })
  async fixWriting(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: FixWritingDto,
  ): Promise<FixWritingResponseDto> {
    await this.aiDiaryGate.assertTextAiAllowed(user.userId, dto.diaryId, dto.aiConsent);
    return this.aiService.fixWriting(user.userId, dto);
  }

  @Post('summarize')
  @RequireFeature('ai')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Summarize a journal entry with optional detail guidance' })
  @ApiResponse({
    status: 200,
    description: 'Entry summary returned successfully',
    type: EntrySummaryResponseDto,
  })
  @ApiResponse({
    status: 403,
    description:
      'The entry’s diary has AI off (`DIARY_AI_OFF`), uses only the writer’s own model (`DIARY_AI_LOCAL`), or asks each ' +
      'time and `aiConsent` is not true (`DIARY_AI_CONSENT_REQUIRED`)',
  })
  async summarizeEntry(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: SummarizeEntryDto,
  ): Promise<EntrySummaryResponseDto> {
    return this.aiService.summarizeEntry(user.userId, dto);
  }

  @Post('inspiration')
  @RequireFeature('ai')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Ask a reflective journal question based on the user tags' })
  @ApiResponse({
    status: 200,
    description: 'Reflective question returned successfully',
    type: InspirationResponseDto,
  })
  async generateInspiration(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: GenerateInspirationDto,
  ): Promise<InspirationResponseDto> {
    return this.aiService.generateInspiration(user.userId, dto);
  }

  @Post('suggest-life-setup')
  @RequireFeature('ai')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Suggest Life tracking areas and metrics during onboarding from a short description' })
  @ApiResponse({
    status: 200,
    description: 'Suggested Life tracking areas and metrics returned successfully',
    type: SuggestLifeSetupResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Description is too short or AI key is not configured' })
  @ApiResponse({ status: 503, description: 'AI or Life tracking is turned off (`FEATURE_DISABLED`)' })
  async suggestLifeSetup(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: SuggestLifeSetupDto,
  ): Promise<SuggestLifeSetupResponseDto> {
    return this.aiLifeSetupService.suggest(user.userId, dto);
  }

  @Post('duplicates')
  @RequireFeature('ai')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Find high-confidence semantic duplicate journal entries' })
  @ApiResponse({
    status: 200,
    description: 'Reviewable duplicate entry groups returned successfully',
    type: DuplicateEntryScanResponseDto,
  })
  async findDuplicates(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: FindDuplicateEntriesDto,
  ): Promise<DuplicateEntryScanResponseDto> {
    return this.aiDuplicateService.findDuplicates(user.userId, dto);
  }

  @Post('semantic-search')
  @RequireFeature('ai')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Search owned journal entries by semantic similarity' })
  @ApiResponse({
    status: 200,
    description: 'Ranked semantic entry matches returned successfully',
    type: SemanticSearchResponseDto,
  })
  async semanticSearch(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: SemanticSearchDto,
  ): Promise<SemanticSearchResponseDto> {
    return this.aiSemanticSearchService.search(user.userId, dto);
  }

  @Post('journal-retag/preview')
  @RequireFeature('ai')
  @ApiOperation({ summary: 'Preview an AI-generated whole-journal theme and retag plan' })
  @ApiResponse({
    status: 201,
    description: 'Reviewable journal retag plan generated successfully',
    type: JournalRetagPlanResponseDto,
  })
  previewJournalRetag(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<JournalRetagPlanResponseDto> {
    return this.aiJournalRetagService.createPlan(user.userId);
  }

  @Post('journal-retag/apply')
  @RequireFeature('ai')
  @ApiOperation({ summary: 'Apply a reviewed journal retag plan to owned entries' })
  @ApiResponse({
    status: 201,
    description: 'Reviewed journal retag plan applied successfully',
    type: ApplyJournalRetagResponseDto,
  })
  applyJournalRetag(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: ApplyJournalRetagDto,
  ): Promise<ApplyJournalRetagResponseDto> {
    return this.aiJournalRetagService.applyPlan(user.userId, dto);
  }

  @Post('chat')
  @RequireFeature('ai')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Chat about a journal entry with AI for analysis or discussion' })
  @ApiResponse({
    status: 200,
    description: 'AI reply returned successfully',
    type: ChatResponseDto,
  })
  @ApiResponse({
    status: 403,
    description:
      'The entry’s diary has AI off (`DIARY_AI_OFF`), uses only the writer’s own model (`DIARY_AI_LOCAL`), or asks each ' +
      'time and `aiConsent` is not true (`DIARY_AI_CONSENT_REQUIRED`)',
  })
  async chat(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: ChatDto,
  ): Promise<ChatResponseDto> {
    return this.aiService.chat(user.userId, dto);
  }

  @Get('history/:entryId')
  @RequireFeature('ai')
  @ApiOperation({ summary: 'Get persisted AI chat history for an entry' })
  @ApiParam({ name: 'entryId', type: Number })
  @ApiResponse({ status: 200, description: 'Stored AI chat history', type: ChatHistoryResponseDto })
  async getHistory(
    @CurrentUser() user: AuthenticatedUser,
    @Param('entryId', ParseIntPipe) entryId: number,
  ): Promise<ChatHistoryResponseDto> {
    return this.aiService.getChatHistory(user.userId, entryId);
  }
}
