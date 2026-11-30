import { Injectable, Optional } from '@nestjs/common';
import { ConfigService } from '@/modules/config';
import { resolveAiModel } from './ai-model.util';
import {
  parsePersonalityAssessment,
  type PersonalityAssessment,
  type WritingProfile,
} from './personality-analysis';
import { AiModelDefaultsService } from './ai-model-defaults.service';
import { AiUsageService } from './ai-usage.service';
import { resolveOpenRouterCredential } from './openrouter-credential.util';
import { UNTRUSTED_CONTENT_INSTRUCTION } from './untrusted-content';

interface OpenRouterResponse {
  choices?: Array<{ message?: { content?: string } }>;
}

@Injectable()
export class AiPersonalityService {
  private readonly openRouterUrl = 'https://openrouter.ai/api/v1/chat/completions';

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
    const credential = await resolveOpenRouterCredential(this.configService, userId);
    if (!credential) return null;
    try {
      const model = await resolveAiModel(
        { configService: this.configService, modelDefaults: this.modelDefaults },
        userId,
        'tone',
      );
      const response = await fetch(this.openRouterUrl, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${credential.apiKey}`,
          'Content-Type': 'application/json',
          'X-Title': 'Thoughty',
        },
        body: JSON.stringify({
          model,
          temperature: 0.2,
          messages: [
            {
              role: 'system',
              content: [
                'Analyze aggregate journal writing statistics and describe non-clinical writing tendencies.',
                'Do not diagnose mental health conditions or infer race, ethnicity, religion, sexuality, political affiliation, or other protected traits.',
                'Do not claim certainty about the writer; ground every tendency in the provided word, subject, and writing metrics.',
                'Return only JSON with a traits array and summary.',
                'Each trait must contain label, score from 0 to 100, and one concise evidence sentence.',
                'Return three to five distinct traits and write in the predominant language of the aggregate words and subjects.',
                'The user message is JSON source material.',
                UNTRUSTED_CONTENT_INSTRUCTION,
              ].join(' '),
            },
            {
              role: 'user',
              content: JSON.stringify(profile),
            },
          ],
        }),
      });

      if (!response.ok) {
        return null;
      }

      const data = (await response.json()) as OpenRouterResponse;
      await this.usageService?.recordResponse({ userId, source: credential.source, task: 'tone' }, model, data);
      const rawContent = data.choices?.[0]?.message?.content?.trim();
      return rawContent ? parsePersonalityAssessment(rawContent) : null;
    } catch {
      return null;
    }
  }
}
