import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LifeArea, LifeMetric, LifeMetricValue, LifeSubArea } from '@/database/entities';
import { LifeAreasController } from './life-areas.controller';
import { LifeAreasService } from './life-areas.service';
import { LifeMetricsController } from './life-metrics.controller';
import { LifeMetricsService } from './life-metrics.service';
import { LifeTemplatesController } from './life-templates.controller';
import { LifeTemplatesService } from './life-templates.service';
import { LifeValuesService } from './life-values.service';

/** Life ERP (ADR 0029): the writer's areas of life, their metrics and the metrics' values, behind the `lifeErp` flag. */
@Module({
  imports: [TypeOrmModule.forFeature([LifeArea, LifeSubArea, LifeMetric, LifeMetricValue])],
  controllers: [LifeAreasController, LifeMetricsController, LifeTemplatesController],
  providers: [LifeAreasService, LifeMetricsService, LifeValuesService, LifeTemplatesService],
})
export class LifeModule {}
