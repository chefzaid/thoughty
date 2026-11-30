import { BadRequestException, Injectable, Optional } from '@nestjs/common';
import { apiError } from '@/common/errors';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Entry } from '@/database/entities';
import { ConfigService } from '@/modules/config';
import { SemanticSearchDto, SemanticSearchResponseDto } from './dto/semantic-search.dto';
import { rankSemanticMatches, requestEmbeddings } from './semantic-search';
import { AiModelDefaultsService } from './ai-model-defaults.service';
import { AiUsageService } from './ai-usage.service';
import { resolveOpenRouterCredential } from './openrouter-credential.util';
import { readableEntryWhere } from '@/common/content-lock';
import { AI_READABLE_WHERE } from '@/common/diary-ai';

const MAX_ANALYZED_ENTRIES = 100;
const MAX_ENTRY_CONTENT_LENGTH = 1200;
const MAX_MATCHES = 20;

@Injectable()
export class AiSemanticSearchService {
  constructor(
    @InjectRepository(Entry)
    private readonly entryRepository: Repository<Entry>,
    private readonly configService: ConfigService,
    private readonly modelDefaults: AiModelDefaultsService,
    @Optional() private readonly usageService?: AiUsageService,
  ) {}

  async search(userId: number, dto: SemanticSearchDto): Promise<SemanticSearchResponseDto> {
    const [foundEntries, totalEntries] = await this.entryRepository.findAndCount({
      where: { userId, ...readableEntryWhere(userId), ...AI_READABLE_WHERE, ...(dto.diaryId == null ? {} : { diaryId: dto.diaryId }) },
      select: { id: true, content: true, tags: true },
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
      return { ...baseResponse, matches: [] };
    }
    const credential = await resolveOpenRouterCredential(this.configService, userId);
    if (!credential) {
      throw apiError(BadRequestException, 'AI_KEY_NOT_CONFIGURED');
    }

    const input = [
      dto.query.trim(),
      ...entries.map((entry) =>
        [entry.tags.slice(0, 10).join(', '), entry.content.slice(0, MAX_ENTRY_CONTENT_LENGTH)]
          .filter(Boolean)
          .join('\n'),
      ),
    ];
    const [queryVector, ...entryVectors] = await requestEmbeddings({
      apiKey: credential.apiKey,
      model: await this.modelDefaults.modelFor('embedding'),
      input,
      onUsage: this.usageService?.reporter({ userId, source: credential.source, task: 'embedding' }),
    });

    return {
      ...baseResponse,
      matches: rankSemanticMatches(
        queryVector!,
        entries.map((entry, index) => ({ id: entry.id, vector: entryVectors[index]! })),
        MAX_MATCHES,
      ),
    };
  }
}
