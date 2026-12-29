import { BadGatewayException, BadRequestException, Injectable, Optional, ServiceUnavailableException } from '@nestjs/common';
import { apiError } from '@/common/errors';
import { FeatureFlagsService } from '@/common/feature-flags';
import { ConfigService } from '@/modules/config';
import { localizeLifeTemplates, type LifeTemplateLanguage } from '@/modules/life/life-template-catalog';
import { AiModelDefaultsService } from './ai-model-defaults.service';
import { AiUsageService } from './ai-usage.service';
import type { SuggestLifeSetupDto, SuggestLifeSetupResponseDto } from './dto/suggest-life-setup.dto';
import {
  buildLifeSetupSuggestionPrompt,
  LIFE_SETUP_SUGGESTION_INSTRUCTION,
  parseLifeSetupSuggestion,
} from './life-setup-suggestions';
import { requireOpenRouterChat } from './openrouter-chat';

/**
 * Suggests Life tracking areas, catalogue metrics/logs, and custom metrics during onboarding from a short description
 * of the writer's life and goals (ADR 0029). Never writes anything; the writer reviews and edits before applying.
 */
@Injectable()
export class AiLifeSetupService {
  constructor(
    private readonly configService: ConfigService,
    private readonly modelDefaults: AiModelDefaultsService,
    @Optional() private readonly usageService?: AiUsageService,
    @Optional() private readonly featureFlags?: FeatureFlagsService,
  ) {}

  async suggest(userId: number, dto: SuggestLifeSetupDto): Promise<SuggestLifeSetupResponseDto> {
    if (this.featureFlags && !(await this.featureFlags.isEnabled('lifeErp'))) {
      throw apiError(ServiceUnavailableException, 'FEATURE_DISABLED');
    }
    const description = dto.description.trim();
    if (description.length < 10) {
      throw apiError(BadRequestException, 'AI_CONTENT_REQUIRED', 'Please describe your life or goals in a little more detail');
    }

    const language: LifeTemplateLanguage = dto.language ?? 'en';
    const catalog = localizeLifeTemplates(language);
    const rawContent = await requireOpenRouterChat(
      {
        configService: this.configService,
        modelDefaults: this.modelDefaults,
        usageService: this.usageService,
      },
      userId,
      {
        task: 'prompt',
        temperature: 0.3,
        system: LIFE_SETUP_SUGGESTION_INSTRUCTION,
        user: buildLifeSetupSuggestionPrompt(description, catalog, language),
      },
      { requireNonEmpty: 'No suggestions received from OpenRouter' },
    );

    const areas = parseLifeSetupSuggestion(rawContent, catalog);
    if (areas.length === 0) {
      throw apiError(BadGatewayException, 'AI_PROVIDER_FAILED', 'Could not parse suggested Life tracking areas');
    }
    return { areas };
  }
}
