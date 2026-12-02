import { entryInDiaryWhere } from '@/common/entry-diaries';
import { BadRequestException, Injectable, Optional } from '@nestjs/common';
import { apiError } from '@/common/errors';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Entry } from '@/database/entities';
import { ConfigService } from '@/modules/config';
import { AiModelDefaultsService } from './ai-model-defaults.service';
import { resolveAiModel } from './ai-model.util';
import { requestDuplicateGroups } from './duplicate-analysis';
import { AiUsageService } from './ai-usage.service';
import { resolveOpenRouterCredential } from './openrouter-credential.util';
import {
  DuplicateEntryScanResponseDto,
  FindDuplicateEntriesDto,
} from './dto/duplicate-entries.dto';
import { readableEntryWhere } from '@/common/content-lock';
import { AI_READABLE_WHERE } from '@/common/diary-ai';

const MAX_ANALYZED_ENTRIES = 40;
const MAX_PREVIEW_LENGTH = 400;

@Injectable()
export class AiDuplicateService {
  constructor(
    private readonly configService: ConfigService,
    @InjectRepository(Entry)
    private readonly entryRepository: Repository<Entry>,
    private readonly modelDefaults: AiModelDefaultsService,
    @Optional() private readonly usageService?: AiUsageService,
  ) {}

  async findDuplicates(
    userId: number,
    dto: FindDuplicateEntriesDto,
  ): Promise<DuplicateEntryScanResponseDto> {
    const [foundEntries, totalEntries] = await this.entryRepository.findAndCount({
      where: { userId, ...readableEntryWhere(userId), ...AI_READABLE_WHERE, ...entryInDiaryWhere(dto.diaryId) },
      select: { id: true, date: true, index: true, diaryId: true, content: true, tags: true },
      order: { date: 'DESC', index: 'DESC' },
      take: MAX_ANALYZED_ENTRIES,
    });
    const entries = foundEntries.filter((entry) => entry.content.trim().length > 0);
    const baseResponse = {
      analyzedEntries: entries.length,
      totalEntries,
      truncated: totalEntries > foundEntries.length,
    };

    if (entries.length < 2) {
      return { ...baseResponse, groups: [] };
    }
    const credential = await resolveOpenRouterCredential(this.configService, userId);
    if (!credential) {
      throw apiError(BadRequestException, 'AI_KEY_NOT_CONFIGURED');
    }

    const model = await resolveAiModel(
      { configService: this.configService, modelDefaults: this.modelDefaults },
      userId,
      'tone',
    );
    const groups = await requestDuplicateGroups({
      apiKey: credential.apiKey,
      model,
      entries,
      onUsage: this.usageService?.reporter({ userId, source: credential.source, task: 'tone' }),
    });
    const entriesById = new Map(entries.map((entry) => [entry.id, entry]));

    return {
      ...baseResponse,
      groups: groups.map((group) => ({
        confidence: group.confidence,
        reason: group.reason,
        entries: group.entryIds.flatMap((entryId) => {
          const entry = entriesById.get(entryId);
          return entry
            ? [
                {
                  id: entry.id,
                  date: entry.date,
                  index: entry.index,
                  diaryId: entry.diaryId,
                  content: entry.content.slice(0, MAX_PREVIEW_LENGTH),
                  tags: entry.tags,
                },
              ]
            : [];
        }),
      })),
    };
  }
}
