import { BadGatewayException, BadRequestException, Injectable } from '@nestjs/common';
import { apiError } from '@/common/errors';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Entry } from '@/database/entities';
import { ConfigService } from '@/modules/config';
import { AiModelDefaultsService } from './ai-model-defaults.service';
import { resolveAiModel } from './ai-model.util';
import { AiUsageService } from './ai-usage.service';
import { resolveOpenRouterCredential } from './openrouter-credential.util';
import { normalizeJournalTheme, requestJournalRetagPlan } from './journal-retagging';
import type {
  ApplyJournalRetagDto,
  ApplyJournalRetagResponseDto,
  JournalRetagPlanResponseDto,
} from './dto/journal-retag.dto';
import { readableEntryWhere } from '@/common/content-lock';
import { AI_READABLE_WHERE } from '@/common/diary-ai';

const MAX_ANALYZED_ENTRIES = 300;

@Injectable()
export class AiJournalRetagService {

  constructor(
    private readonly configService: ConfigService,
    @InjectRepository(Entry)
    private readonly entryRepository: Repository<Entry>,
    private readonly modelDefaults: AiModelDefaultsService,
    private readonly usageService: AiUsageService,
  ) {}

  async createPlan(userId: number): Promise<JournalRetagPlanResponseDto> {
    const [foundEntries, totalEntries] = await this.entryRepository.findAndCount({
      where: { userId, ...readableEntryWhere(userId), ...AI_READABLE_WHERE },
      select: { id: true, date: true, index: true, content: true, tags: true },
      order: { date: 'DESC', index: 'ASC' },
      take: MAX_ANALYZED_ENTRIES,
    });
    const entries = foundEntries.filter((entry) => entry.content.trim().length > 0);
    const baseResponse = {
      analyzedEntries: entries.length,
      totalEntries,
      truncated: totalEntries > foundEntries.length,
    };
    if (entries.length === 0) {
      return { ...baseResponse, themes: [], entries: [] };
    }

    const credential = await resolveOpenRouterCredential(this.configService, userId);
    if (!credential) {
      throw apiError(BadRequestException, 'AI_KEY_NOT_CONFIGURED');
    }
    const model = await resolveAiModel(
      { configService: this.configService, modelDefaults: this.modelDefaults },
      userId,
      'tag',
    );
    const plan = await requestJournalRetagPlan({
      apiKey: credential.apiKey,
      model,
      entries,
      onUsage: this.usageService.reporter({ userId, source: credential.source, task: 'tag' }),
    });
    if (plan.themes.length === 0 || plan.assignments.length === 0) {
      throw apiError(BadGatewayException, 'AI_PROVIDER_FAILED', 'OpenRouter returned an invalid journal retag plan');
    }

    const assignments = new Map(
      plan.assignments.map((assignment) => [assignment.entryId, assignment.tags]),
    );
    return {
      ...baseResponse,
      themes: plan.themes,
      entries: entries.map((entry) => ({
        id: entry.id,
        date: entry.date,
        index: entry.index,
        currentTags: entry.tags,
        suggestedTags: assignments.get(entry.id) ?? [],
      })),
    };
  }

  async applyPlan(
    userId: number,
    dto: ApplyJournalRetagDto,
  ): Promise<ApplyJournalRetagResponseDto> {
    const uniqueAssignments = new Map(
      dto.assignments.map((assignment) => [assignment.entryId, assignment.tags]),
    );
    if (uniqueAssignments.size === 0) {
      throw apiError(BadRequestException, 'VALIDATION_FAILED', 'At least one retag assignment is required');
    }

    const entries = await this.entryRepository.find({
      where: { userId, id: In([...uniqueAssignments.keys()]), ...readableEntryWhere(userId), ...AI_READABLE_WHERE },
    });
    if (entries.length !== uniqueAssignments.size) {
      throw apiError(BadRequestException, 'ENTRIES_NOT_FOUND', 'One or more entries are unavailable');
    }

    for (const entry of entries) {
      const suggested = [
        ...new Set(
          (uniqueAssignments.get(entry.id) ?? []).map(normalizeJournalTheme).filter(Boolean),
        ),
      ];
      if (dto.mode === 'replace') {
        entry.tags = suggested;
        continue;
      }
      const existingKeys = new Set(entry.tags.map(normalizeJournalTheme));
      entry.tags = [...entry.tags, ...suggested.filter((tag) => !existingKeys.has(tag))].slice(
        0,
        20,
      );
    }
    await this.entryRepository.save(entries);
    return { success: true, affectedEntries: entries.length };
  }
}
