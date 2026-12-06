import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LifeArea, LifeCheckInReflection, LifeDashboard, LifeDashboardWidget, LifeEntryLink, LifeEra, LifeGoal, LifeLog, LifeLogField, LifeLogItem, LifeLogItemValue, LifeMetric, LifeMetricValue, LifeScale, LifeSubArea } from '@/database/entities';
import { LifeAreaEntriesService } from './life-area-entries.service';
import { LifeCheckInReflectionsService } from './life-check-in-reflections.service';
import { LifeCheckInService } from './life-check-in.service';
import { LifeCountersService } from './life-counters';
import { LifeDashboardsController } from './life-dashboards.controller';
import { LifeDashboardsService } from './life-dashboards.service';
import { LifeLogFeedsService } from './life-log-feeds';
import { LifeEntryLinksService } from './life-entry-links.service';
import { LifeGoalsController } from './life-goals.controller';
import { LifeGoalsService } from './life-goals.service';
import { LifeLinksController } from './life-links.controller';
import { LifeAreasController } from './life-areas.controller';
import { LifeAreasService } from './life-areas.service';
import { LifeLogItemsService } from './life-log-items.service';
import { LifeLogsController } from './life-logs.controller';
import { LifeLogsService } from './life-logs.service';
import { LifeMetricsController } from './life-metrics.controller';
import { LifeMetricsService } from './life-metrics.service';
import { LifeScalesController } from './life-scales.controller';
import { LifeScalesService } from './life-scales.service';
import { LifeTemplatesController } from './life-templates.controller';
import { LifeTemplatesService } from './life-templates.service';
import { LifeValueBatchService } from './life-value-batch';
import { LifeValuesService } from './life-values.service';
import { WritersCalendarModule } from '@/modules/writers-calendar';

/** Life ERP (ADR 0029): the writer's areas of life, their metrics, scale presets, the metrics' values, the logs, notes on values and items, counters, the check-in and its reflections, goals, dashboards, behind the `lifeErp` flag. */
@Module({
  imports: [
    TypeOrmModule.forFeature([LifeArea, LifeSubArea, LifeMetric, LifeMetricValue, LifeScale, LifeEra, LifeLog, LifeLogField, LifeLogItem, LifeLogItemValue, LifeEntryLink, LifeCheckInReflection, LifeGoal, LifeDashboard, LifeDashboardWidget]),
    WritersCalendarModule,
  ],
  controllers: [LifeAreasController, LifeMetricsController, LifeScalesController, LifeTemplatesController, LifeLogsController, LifeLinksController, LifeGoalsController, LifeDashboardsController],
  providers: [LifeAreasService, LifeMetricsService, LifeScalesService, LifeValuesService, LifeValueBatchService, LifeTemplatesService, LifeLogsService, LifeLogItemsService, LifeEntryLinksService, LifeAreaEntriesService, LifeCheckInService, LifeCountersService, LifeLogFeedsService, LifeCheckInReflectionsService, LifeGoalsService, LifeDashboardsService],
  exports: [LifeCheckInService],
})
export class LifeModule {}
