import { entryInDiarySql } from '@/common/entry-diaries';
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
import { hideLockedEntries } from '@/common/content-lock';
import { aiReadableEntrySql } from '@/common/diary-ai';
import { SharedDiaryAccessService, entryReadScope } from '@/modules/shared-diaries/shared-diary-access.service';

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
    @Optional() private readonly sharedDiaries?: SharedDiaryAccessService,
  ) {}

  /**
   * The writer's newest entries (at most 100) ranked by how close their meaning is to the query. In a diary shared
   * with the writer (ADR 0026) the other members' entries they may reach count too, under the diary's AI mode (its
   * owner's), but only while the request goes out with Thoughty's key: never with the writer's own key, which would
   * hand another member's words to the writer's own AI account.
   */
  async search(userId: number, dto: SemanticSearchDto): Promise<SemanticSearchResponseDto> {
    const credential = await resolveOpenRouterCredential(this.configService, userId);
    const shared = credential?.source === 'server' && this.sharedDiaries ? await this.sharedDiaries.sharedDiaryIds(userId) : [];
    const scope = entryReadScope(userId, shared, dto.diaryId);
    const qb = this.entryRepository
      .createQueryBuilder('e')
      .select(['e.id', 'e.content', 'e.tags'])
      .where(scope.where, scope.parameters)
      .andWhere(aiReadableEntrySql('e'))
      .orderBy('e.date', 'DESC')
      .addOrderBy('e.index', 'ASC')
      .addOrderBy('e.id', 'ASC')
      .take(MAX_ANALYZED_ENTRIES);
    if (dto.diaryId != null) {
      qb.andWhere(entryInDiarySql('e', ':diaryId'), { diaryId: dto.diaryId });
    }
    hideLockedEntries(qb, userId);
    const [foundEntries, totalEntries] = await qb.getManyAndCount();
    const entries = foundEntries.filter((entry) => entry.content.trim().length > 0);
    const baseResponse = {
      analyzedEntries: entries.length,
      totalEntries,
      truncated: totalEntries > foundEntries.length,
    };

    if (entries.length === 0) {
      return { ...baseResponse, matches: [] };
    }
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
