import { SharedDiariesModule } from '@/modules/shared-diaries/shared-diaries.module';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AiChatHistory, AiUsageEvent, Diary, Entry } from '@/database/entities';
import { UserConfigModule } from '@/modules/config';
import { LifeModule } from '@/modules/life';
import { AiController } from './ai.controller';
import { AiBookComposerService } from './ai-book-composer.service';
import { AiService } from './ai.service';
import { AiPersonalityService } from './ai-personality.service';
import { AiDuplicateService } from './ai-duplicate.service';
import { AiSemanticSearchService } from './ai-semantic-search.service';
import { AiCredentialsService } from './ai-credentials.service';
import { AiUsageService } from './ai-usage.service';
import { AiJournalRetagService } from './ai-journal-retag.service';
import { AiYearMoodService } from './ai-year-mood.service';
import { AiWeeklyReflectionService } from './ai-weekly-reflection.service';
import { AiEntriesChatService } from './ai-entries-chat.service';
import { AiMemoirFollowUpsService } from './ai-memoir-follow-ups.service';
import { AiDiaryGateService } from './ai-diary-gate.service';
import { AiLifeSetupService } from './ai-life-setup.service';
import { AiModelDefaultsService } from './ai-model-defaults.service';

@Module({
  imports: [UserConfigModule, SharedDiariesModule, LifeModule, TypeOrmModule.forFeature([Entry, Diary, AiChatHistory, AiUsageEvent])],
  controllers: [AiController],
  providers: [
    AiService,
    AiBookComposerService,
    AiPersonalityService,
    AiDuplicateService,
    AiSemanticSearchService,
    AiCredentialsService,
    AiUsageService,
    AiJournalRetagService,
    AiYearMoodService,
    AiWeeklyReflectionService,
    AiEntriesChatService,
    AiMemoirFollowUpsService,
    AiDiaryGateService,
    AiLifeSetupService,
    AiModelDefaultsService,
  ],
  exports: [AiService, AiBookComposerService, AiPersonalityService, AiUsageService, AiCredentialsService, AiYearMoodService, AiWeeklyReflectionService, AiEntriesChatService, AiMemoirFollowUpsService, AiDiaryGateService, AiLifeSetupService, AiModelDefaultsService],
})
export class AiModule {}
