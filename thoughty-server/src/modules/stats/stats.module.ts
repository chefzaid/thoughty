import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Diary, Entry } from '@/database/entities';
import { AiModule } from '@/modules/ai';
import { StatsController } from './stats.controller';
import { StatsService } from './stats.service';
import { StatsJournalAnalysisService } from './stats-journal-analysis.service';
import { StatsPersonalityAnalysisService } from './stats-personality-analysis.service';
import { StatsCorrelationService } from './stats-correlation.service';
import { StatsMoodService } from './stats-mood.service';
import { StatsGoalService } from './stats-goal.service';
import { StatsStreakService } from './stats-streak.service';
import { StatsWritingTimesService } from './stats-writing-times.service';
import { StatsRecordsService } from './stats-records.service';
import { StatsTopWordsService } from './stats-top-words.service';
import { StatsWritersService } from './stats-writers.service';
import { SharedDiariesModule } from '@/modules/shared-diaries/shared-diaries.module';
import { WritersCalendarModule } from '@/modules/writers-calendar';

@Module({
  imports: [TypeOrmModule.forFeature([Diary, Entry]), AiModule, SharedDiariesModule, WritersCalendarModule],
  controllers: [StatsController],
  providers: [
    StatsService,
    StatsJournalAnalysisService,
    StatsPersonalityAnalysisService,
    StatsCorrelationService,
    StatsMoodService,
    StatsGoalService,
    StatsStreakService,
    StatsWritingTimesService,
    StatsRecordsService,
    StatsTopWordsService,
    StatsWritersService,
  ],
  exports: [StatsService, StatsStreakService],
})
export class StatsModule {}
