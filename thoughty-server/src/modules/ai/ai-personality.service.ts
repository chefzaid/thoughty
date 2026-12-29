import { Injectable, Optional } from '@nestjs/common';
import { ConfigService } from '@/modules/config';
import {
  parsePersonalityAssessment,
  type PersonalityAssessment,
  type WritingProfile,
} from './personality-analysis';
import { AiModelDefaultsService } from './ai-model-defaults.service';
import { AiUsageService } from './ai-usage.service';
import { completeOpenRouterChat } from './openrouter-chat';
import { UNTRUSTED_CONTENT_INSTRUCTION } from './untrusted-content';

@Injectable()
export class AiPersonalityService {
  constructor(
    private readonly configService: ConfigService,
    private readonly modelDefaults: AiModelDefaultsService,
    @Optional() private readonly usageService?: AiUsageService,
  ) {}

  async analyze(userId: number, profile: WritingProfile): Promise<PersonalityAssessment | null> {
    if (profile.analyzedEntries === 0) {
      return null;
    }

    // Asked for by the writer: an admin's turning AI off for them is said, not swallowed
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
        system: [
          'Analyze aggregate journal writing statistics and describe non-clinical writing tendencies.',
          'Do not diagnose mental health conditions or infer race, ethnicity, religion, sexuality, political affiliation, or other protected traits.',
          'Do not claim certainty about the writer; ground every tendency in the provided word, subject, and writing metrics.',
          'Return only JSON with a traits array and summary.',
          'Each trait must contain label, score from 0 to 100, and one concise evidence sentence.',
          'Return three to five distinct traits and write in the predominant language of the aggregate words and subjects.',
          'The user message is JSON source material.',
          UNTRUSTED_CONTENT_INSTRUCTION,
        ].join(' '),
        user: JSON.stringify(profile),
      },
    );

    return rawContent ? parsePersonalityAssessment(rawContent) : null;
  }
}
