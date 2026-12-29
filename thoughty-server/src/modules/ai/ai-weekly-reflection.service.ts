import { Injectable, Optional } from '@nestjs/common';
import { ConfigService } from '@/modules/config';
import { AiModelDefaultsService } from './ai-model-defaults.service';
import { AiUsageService } from './ai-usage.service';
import { completeOpenRouterChat } from './openrouter-chat';
import {
  buildWeeklyReflectionPrompt,
  parseWeeklyReflection,
  WEEKLY_REFLECTION_INSTRUCTIONS,
  type WeeklyReflectionEntry,
  type WeeklyReflectionLifeContext,
  type WeeklyReflectionReading,
} from './weekly-reflection';

/** Reads seven days of entries for their recurring themes, a short summary and one question for the week ahead. */
@Injectable()
export class AiWeeklyReflectionService {
  constructor(
    private readonly configService: ConfigService,
    private readonly modelDefaults: AiModelDefaultsService,
    @Optional() private readonly usageService?: AiUsageService,
  ) {}

  /** Null when there is nothing to read, AI is not available to the writer, or the answer cannot be used. */
  async reflect(
    userId: number,
    week: { from: string; to: string },
    entries: WeeklyReflectionEntry[],
    life?: WeeklyReflectionLifeContext | null,
  ): Promise<WeeklyReflectionReading | null> {
    if (entries.length === 0) {
      return null;
    }

    const rawContent = await completeOpenRouterChat(
      {
        configService: this.configService,
        modelDefaults: this.modelDefaults,
        usageService: this.usageService,
      },
      userId,
      {
        task: 'summary',
        temperature: 0.4,
        system: WEEKLY_REFLECTION_INSTRUCTIONS,
        user: buildWeeklyReflectionPrompt(week, entries, life),
      },
    );
    return rawContent ? parseWeeklyReflection(rawContent) : null;
  }
}
