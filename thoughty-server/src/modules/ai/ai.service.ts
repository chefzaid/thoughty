import { entryInDiaryWhere } from '@/common/entry-diaries';
import {
  BadGatewayException,
  BadRequestException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { apiError } from '@/common/errors';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AiChatHistory, Entry } from '@/database/entities';
import { ConfigService } from '@/modules/config';
import { SuggestTagsDto } from './dto/suggest-tags.dto';
import { FixWritingDto, type FixWritingMode } from './dto/fix-writing.dto';
import { ChatDto, ChatHistoryResponseDto, ChatMessageDto } from './dto/chat.dto';
import { SummarizeEntryDto } from './dto/summarize-entry.dto';
import { GenerateInspirationDto } from './dto/inspiration.dto';
import { FeatureFlagsService } from '@/common/feature-flags';
import { shiftDay } from '@/common/utils/writers-day.util';
import { LifeMonthService } from '@/modules/life/life-month.service';
import { requestEntrySummary, type EntrySummaryLifeContext } from './entry-summary';
import { requestTagSuggestions } from './tag-suggestions';
import { parseJournalAnalysis, type JournalAnalysis } from './journal-analysis';
import { INSPIRATION_ENTRY_WINDOW, requestInspiration, summarizeThemes } from './inspiration';
import { resolveAiModel } from './ai-model.util';
import { AiModelDefaultsService } from './ai-model-defaults.service';
import type { AiTask } from './ai-tasks';
import { AiUsageService } from './ai-usage.service';
import {
  completeOpenRouterChat,
  requireOpenRouterChat,
  requireOpenRouterCredential,
  type OpenRouterChatServices,
} from './openrouter-chat';
import { resolveOpenRouterCredential } from './openrouter-credential.util';
import { UNTRUSTED_CONTENT_INSTRUCTION, untrustedBlock, unwrapBlock } from './untrusted-content';
import { ENTRY_CHAT_INSTRUCTION, FIX_WRITING_INSTRUCTIONS } from './prompt-instructions';
import { assertEntryNotSealed } from '@/modules/time-capsules/time-capsule.guard';
import { assertEntryUnlocked, readableEntryWhere } from '@/common/content-lock';
import { AI_READABLE_WHERE, assertEntryAiAllowed } from '@/common/diary-ai';

export type { JournalAnalysis, SubjectAnalysis, ToneMoodAnalysis } from './journal-analysis';

@Injectable()
export class AiService {
  constructor(
    private readonly configService: ConfigService,
    @InjectRepository(Entry)
    private readonly entryRepository: Repository<Entry>,
    @InjectRepository(AiChatHistory)
    private readonly chatHistoryRepository: Repository<AiChatHistory>,
    private readonly modelDefaults: AiModelDefaultsService,
    @Optional() private readonly usageService?: AiUsageService,
    @Optional() private readonly lifeMonthService?: LifeMonthService,
    @Optional() private readonly featureFlags?: FeatureFlagsService,
  ) {}

  private chatServices(): OpenRouterChatServices {
    return {
      configService: this.configService,
      modelDefaults: this.modelDefaults,
      usageService: this.usageService,
    };
  }

  /**
   * The writer's entry, for an AI feature about it; a sealed time capsule is refused until it opens, and a
   * locked entry (423) unless the request is unlocked.
   */
  private async assertEntryOwnership(userId: number, entryId: number): Promise<Entry> {
    const entry = await this.entryRepository.findOne({ where: { id: entryId, userId } });
    if (!entry) {
      throw apiError(NotFoundException, 'ENTRY_NOT_FOUND');
    }
    assertEntryNotSealed(entry);
    assertEntryUnlocked(entry);
    return entry;
  }

  async getChatHistory(userId: number, entryId: number): Promise<ChatHistoryResponseDto> {
    await this.assertEntryOwnership(userId, entryId);

    const history = await this.chatHistoryRepository.findOne({ where: { userId, entryId } });

    return {
      entryId,
      messages: history?.messages ?? [],
    };
  }

  private async saveChatHistory(
    userId: number,
    entryId: number,
    messages: ChatMessageDto[],
  ): Promise<void> {
    const existingHistory = await this.chatHistoryRepository.findOne({
      where: { userId, entryId },
    });

    await this.chatHistoryRepository.save({
      ...existingHistory,
      userId,
      entryId,
      messages,
    });
  }

  private getModel(userId: number, task: AiTask): Promise<string> {
    return resolveAiModel({ configService: this.configService, modelDefaults: this.modelDefaults }, userId, task);
  }

  isConfigured(): boolean;
  isConfigured(userId: number): Promise<boolean>;
  isConfigured(userId?: number): boolean | Promise<boolean> {
    if (userId === undefined) return Boolean(process.env.OPENROUTER_API_KEY?.trim());
    return resolveOpenRouterCredential(this.configService, userId).then(Boolean);
  }

  private getFixWritingInstruction(mode: FixWritingMode | undefined): string {
    return FIX_WRITING_INSTRUCTIONS[mode ?? 'grammar'] ?? FIX_WRITING_INSTRUCTIONS.grammar;
  }

  async suggestTags(userId: number, dto: SuggestTagsDto): Promise<{ tags: string[] }> {
    if (!dto.content.trim()) {
      throw apiError(BadRequestException, 'AI_CONTENT_REQUIRED', 'Content is required for tag suggestions');
    }

    const model = await this.getModel(userId, 'tag');
    const credential = await requireOpenRouterCredential(this.configService, userId);
    const maxTags = Math.min(Math.max(dto.maxTags ?? 5, 1), 10);
    const existingTags = dto.existingTags?.filter(Boolean) ?? [];

    return {
      tags: await requestTagSuggestions({
        apiKey: credential.apiKey,
        model,
        content: dto.content,
        existingTags,
        maxTags,
        onUsage: this.usageService?.reporter({ userId, source: credential.source, task: 'tag' }),
      }),
    };
  }

  async autoTagEntry(
    userId: number,
    content: string,
    existingTags: string[] = [],
    maxTags = 5,
  ): Promise<string[]> {
    if (!content.trim() || maxTags <= 0) {
      return [];
    }

    try {
      // An entry saves with the tags it was given when AI is not available to the writer, an admin's turning it off
      // for them included
      const credential = await resolveOpenRouterCredential(this.configService, userId);
      if (!credential) {
        return [];
      }
      const model = await this.getModel(userId, 'tag');
      return await requestTagSuggestions({
        apiKey: credential.apiKey,
        model,
        content,
        existingTags,
        maxTags: Math.min(Math.max(maxTags, 1), 10),
        onUsage: this.usageService?.reporter({ userId, source: credential.source, task: 'tag' }),
      });
    } catch {
      return [];
    }
  }

  async fixWriting(userId: number, dto: FixWritingDto): Promise<{ content: string }> {
    if (!dto.content.trim()) {
      throw apiError(BadRequestException, 'AI_CONTENT_REQUIRED', 'Content is required for writing fixes');
    }

    const model = await this.getModel(userId, 'writing');
    const rawCorrected = await requireOpenRouterChat(
      this.chatServices(),
      userId,
      {
        task: 'writing',
        temperature: 0.2,
        system: this.getFixWritingInstruction(dto.mode),
        user: untrustedBlock('text', dto.content),
      },
      { model },
    );
    const corrected = unwrapBlock('text', rawCorrected).trim();

    return { content: corrected || dto.content };
  }

  private async loadEntryLifeContext(
    userId: number,
    entry: Entry,
    aiConsent: boolean | undefined,
  ): Promise<EntrySummaryLifeContext | undefined> {
    if (!this.lifeMonthService || !this.featureFlags) return undefined;
    if (!(await this.featureFlags.isEnabled('lifeErp'))) return undefined;
    if ((await this.configService.getConfig(userId)).lifeTracking !== 'true') return undefined;

    const rawDate: unknown = entry.date;
    const entryDate = typeof rawDate === 'string'
      ? rawDate.slice(0, 10)
      : rawDate instanceof Date
        ? rawDate.toISOString().slice(0, 10)
        : '';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(entryDate)) return undefined;

    const context = await this.lifeMonthService.contextForAi(
      userId,
      { from: shiftDay(entryDate, -6), to: entryDate },
      { consentedDiaryId: aiConsent ? (entry.diaryId ?? null) : null, entryId: entry.id },
    );
    if (!context) return undefined;
    return {
      lifeScore: context.scores.life === null ? null : Number(context.scores.life.toFixed(1)),
      areaScores: context.scores.areas.map((area) => ({ area: area.areaName, score: Number(area.score.toFixed(1)) })),
      logs: context.logs.map((log) => ({ log: log.logName, count: log.count, titles: log.titles })),
    };
  }

  async summarizeEntry(userId: number, dto: SummarizeEntryDto): Promise<{ summary: string }> {
    const entry = await this.assertEntryOwnership(userId, dto.entryId);
    assertEntryAiAllowed(entry, dto.aiConsent);
    if (!entry.content.trim()) {
      throw apiError(BadRequestException, 'AI_CONTENT_REQUIRED');
    }
    const credential = await requireOpenRouterCredential(this.configService, userId);
    const model = await this.getModel(userId, 'summary');
    const lifeTracking = dto.includeLife ? await this.loadEntryLifeContext(userId, entry, dto.aiConsent) : undefined;
    const summary = await requestEntrySummary({
      ...dto,
      content: entry.content,
      lifeTracking,
      apiKey: credential.apiKey,
      model,
      onUsage: this.usageService?.reporter({ userId, source: credential.source, task: 'summary' }),
    });
    return { summary };
  }

  async generateInspiration(
    userId: number,
    dto: GenerateInspirationDto,
  ): Promise<{ question: string }> {
    const entries = await this.entryRepository.find({
      where: { userId, ...readableEntryWhere(userId), ...AI_READABLE_WHERE, ...entryInDiaryWhere(dto.diaryId) },
      select: { tags: true },
      order: { date: 'DESC', index: 'DESC' },
      take: INSPIRATION_ENTRY_WINDOW,
    });
    const { themes, recentThemes } = summarizeThemes(entries.map(({ tags }) => tags ?? []));
    if (themes.length === 0) {
      throw apiError(BadRequestException, 'AI_TAGGED_ENTRIES_REQUIRED');
    }
    const credential = await requireOpenRouterCredential(this.configService, userId);
    const model = await this.getModel(userId, 'prompt');
    return {
      question: await requestInspiration({
        apiKey: credential.apiKey,
        model,
        themes,
        recentThemes,
        onUsage: this.usageService?.reporter({ userId, source: credential.source, task: 'prompt' }),
      }),
    };
  }

  async chat(userId: number, dto: ChatDto): Promise<{ reply: string }> {
    assertEntryAiAllowed(await this.assertEntryOwnership(userId, dto.entryId), dto.aiConsent);

    if (!dto.entryContent.trim()) {
      throw apiError(BadRequestException, 'AI_CONTENT_REQUIRED');
    }

    if (dto.messages.length === 0) {
      throw apiError(BadRequestException, 'VALIDATION_FAILED', 'At least one message is required');
    }

    const reply = await requireOpenRouterChat(
      this.chatServices(),
      userId,
      {
        task: 'chat',
        temperature: 0.5,
        system: [ENTRY_CHAT_INSTRUCTION, '', untrustedBlock('journal_entry', dto.entryContent)].join('\n'),
        user: dto.messages.map((m) => ({ role: m.role, content: m.content })),
      },
      { requireNonEmpty: 'No response received from OpenRouter' },
    );

    await this.saveChatHistory(userId, dto.entryId, [
      ...dto.messages,
      { role: 'assistant', content: reply },
    ]);

    return { reply };
  }

  async listModels(userId = 0): Promise<{ id: string; name: string }[]> {
    const credential = await requireOpenRouterCredential(this.configService, userId);

    const response = await fetch('https://openrouter.ai/api/v1/models', {
      headers: {
        Authorization: `Bearer ${credential.apiKey}`,
        'X-Title': 'Thoughty',
      },
    });

    if (!response.ok) {
      throw apiError(BadGatewayException, 'AI_PROVIDER_FAILED', 'Failed to fetch models from OpenRouter');
    }

    const data = (await response.json()) as { data?: Array<{ id?: string; name?: string }> };
    const models = data.data ?? [];

    return models
      .filter(
        (m): m is { id: string; name: string } =>
          typeof m.id === 'string' && typeof m.name === 'string',
      )
      .map(({ id, name }) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  async analyzeJournal(
    userId: number,
    entries: Array<Pick<Entry, 'id' | 'content' | 'date' | 'tags'>>,
  ): Promise<JournalAnalysis | null> {
    const preparedEntries = entries
      .filter((entry) => typeof entry.content === 'string' && entry.content.trim().length > 0)
      .slice(0, 40);

    if (preparedEntries.length === 0) {
      return null;
    }

    try {
      // Read with the statistics, unasked: none when AI is not available to the writer (or turned off for them)
      const rawContent = await completeOpenRouterChat(this.chatServices(), userId, {
        task: 'tone',
        temperature: 0.2,
        system: [
          'You analyze a batch of journal entries and summarize their mood, writing tone, and discussed subjects.',
          'Return only JSON with the keys dominantMood, dominantTone, moodBreakdown, toneBreakdown, summary, subjectBreakdown, and subjectSummary.',
          'All breakdowns must be JSON objects whose values are integer counts of entries.',
          'Use concise lowercase labels and merge closely related subjects instead of repeating synonyms.',
          'Use the predominant language of the entries for labels and summaries.',
          'Each summary must be one short sentence with no markdown.',
          'Each entry is a <journal_entry> block of the user message.',
          UNTRUSTED_CONTENT_INSTRUCTION,
        ].join(' '),
        user: preparedEntries
          .map((entry) =>
            untrustedBlock(
              'journal_entry',
              [
                `Entry ${entry.id}`,
                `Date: ${entry.date}`,
                entry.tags.length > 0 ? `Tags: ${entry.tags.join(', ')}` : 'Tags: none',
                `Content: ${entry.content.slice(0, 1200)}`,
              ].join('\n'),
            ),
          )
          .join('\n\n'),
      });

      return rawContent ? parseJournalAnalysis(rawContent, preparedEntries.length) : null;
    } catch {
      return null;
    }
  }
}
