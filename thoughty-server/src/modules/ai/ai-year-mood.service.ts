import { Injectable, Optional } from '@nestjs/common';
import { ConfigService } from '@/modules/config';
import { AiModelDefaultsService } from './ai-model-defaults.service';
import { AiUsageService } from './ai-usage.service';
import { completeOpenRouterChat } from './openrouter-chat';
import {
  buildYearMoodPrompt,
  parseYearMood,
  YEAR_MOOD_INSTRUCTIONS,
  type YearMoodReading,
  type YearMoodSample,
} from './year-mood-analysis';

/** Reads the mood of each month of a year from a sample of its entries. */
@Injectable()
export class AiYearMoodService {
  constructor(
    private readonly configService: ConfigService,
    private readonly modelDefaults: AiModelDefaultsService,
    @Optional() private readonly usageService?: AiUsageService,
  ) {}

  /** Null when AI is not available to the writer or the answer cannot be used. */
  async read(userId: number, samples: YearMoodSample[]): Promise<YearMoodReading | null> {
    if (samples.length === 0) {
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
        task: 'tone',
        temperature: 0.2,
        system: YEAR_MOOD_INSTRUCTIONS,
        user: buildYearMoodPrompt(samples),
      },
    );
    return rawContent
      ? parseYearMood(
          rawContent,
          samples.map((sample) => sample.month),
        )
      : null;
  }
}
