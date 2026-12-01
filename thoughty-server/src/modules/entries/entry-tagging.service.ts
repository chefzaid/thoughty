import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Diary } from '@/database/entities';
import { sanitizeString } from '@/common/utils';
import { AiService } from '@/modules/ai';
import { ConfigService } from '@/modules/config';
import { FeatureFlagsService } from '@/common/feature-flags';

/** Tags as an entry keeps them: trimmed, cleaned, at most 50 characters each, each once. */
export function sanitizeEntryTags(rawTags: string[]): string[] {
  return [...new Set(rawTags.map((tag: string) => sanitizeString(tag.trim()).substring(0, 50)).filter(Boolean))];
}

@Injectable()
export class EntryTaggingService {
  constructor(
    private readonly configService: ConfigService,
    private readonly aiService: AiService,
    private readonly featureFlags: FeatureFlagsService,
    @InjectRepository(Diary)
    private readonly diaryRepository: Repository<Diary>,
  ) {}

  /** The tags an entry saves with: those given, then the AI's up to the writer's limit, unless its diary (`diaryId`) has AI off, asks before each AI request (saving is not a request the writer saw) or uses only the writer's own model. */
  async resolveSavedTags(userId: number, text: string, rawTags: string[], diaryId?: number | null): Promise<string[]> {
    const sanitizedTags = sanitizeEntryTags(rawTags);

    const config = await this.configService.getConfig(userId);
    const autoTagMaxTags = Number.parseInt(String(config.autoTagMaxTags || '0'), 10);

    if (!Number.isFinite(autoTagMaxTags) || autoTagMaxTags <= 0 || sanitizedTags.length >= autoTagMaxTags) {
      return sanitizedTags;
    }
    // With AI switched off, an entry saves with the tags it was given
    if (!(await this.featureFlags.isEnabled('ai'))) {
      return sanitizedTags;
    }
    // The diary's mode is its owner's, also for a co-writer's entry of a diary shared with them (ADR 0026); the entry's
    // diary was checked as one the writer may write in before it saved
    if (diaryId && (await this.diaryRepository.exists({ where: { id: diaryId, aiMode: In(['off', 'ask', 'local']) } }))) {
      return sanitizedTags;
    }

    const suggestedTags = await this.aiService.autoTagEntry(
      userId,
      text,
      sanitizedTags,
      autoTagMaxTags - sanitizedTags.length,
    );

    return [...sanitizedTags, ...suggestedTags];
  }
}