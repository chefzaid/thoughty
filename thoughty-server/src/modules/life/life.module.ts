import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LifeArea, LifeEra, LifeMetric, LifeMetricValue, LifeScale, LifeSubArea } from '@/database/entities';
import { LifeAreasController } from './life-areas.controller';
import { LifeAreasService } from './life-areas.service';
import { LifeMetricsController } from './life-metrics.controller';
import { LifeMetricsService } from './life-metrics.service';
import { LifeScalesController } from './life-scales.controller';
import { LifeScalesService } from './life-scales.service';
import { LifeTemplatesController } from './life-templates.controller';
import { LifeTemplatesService } from './life-templates.service';
import { LifeValuesService } from './life-values.service';

/** Life ERP (ADR 0029): the writer's areas of life, their metrics, scale presets and the metrics' values, behind the `lifeErp` flag. */
@Module({
  imports: [TypeOrmModule.forFeature([LifeArea, LifeSubArea, LifeMetric, LifeMetricValue, LifeScale, LifeEra])],
  controllers: [LifeAreasController, LifeMetricsController, LifeScalesController, LifeTemplatesController],
  providers: [LifeAreasService, LifeMetricsService, LifeScalesService, LifeValuesService, LifeTemplatesService],
})
export class LifeModule {}
