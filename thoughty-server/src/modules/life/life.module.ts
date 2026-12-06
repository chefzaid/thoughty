import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LifeArea, LifeEntryLink, LifeEra, LifeLog, LifeLogField, LifeLogItem, LifeLogItemValue, LifeMetric, LifeMetricValue, LifeScale, LifeSubArea } from '@/database/entities';
import { LifeAreaEntriesService } from './life-area-entries.service';
import { LifeCheckInService } from './life-check-in.service';
import { LifeEntryLinksService } from './life-entry-links.service';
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
import { LifeValuesService } from './life-values.service';

/** Life ERP (ADR 0029): the writer's areas of life, their metrics, scale presets, the metrics' values, the logs, notes on values and the check-in, behind the `lifeErp` flag. */
@Module({
  imports: [TypeOrmModule.forFeature([LifeArea, LifeSubArea, LifeMetric, LifeMetricValue, LifeScale, LifeEra, LifeLog, LifeLogField, LifeLogItem, LifeLogItemValue, LifeEntryLink])],
  controllers: [LifeAreasController, LifeMetricsController, LifeScalesController, LifeTemplatesController, LifeLogsController, LifeLinksController],
  providers: [LifeAreasService, LifeMetricsService, LifeScalesService, LifeValuesService, LifeTemplatesService, LifeLogsService, LifeLogItemsService, LifeEntryLinksService, LifeAreaEntriesService, LifeCheckInService],
  exports: [LifeCheckInService],
})
export class LifeModule {}
