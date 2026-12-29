import { applyDecorators } from '@nestjs/common';
import { ApiProperty, PartialType } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsIn, IsOptional, IsString, Max, MaxLength, Min, MinLength, ValidateIf, ValidateNested } from 'class-validator';
import { StrictInt } from '@/common/validation';
import {
  LIFE_WIDGET_CHARTS,
  LIFE_WIDGET_KINDS,
  LIFE_WIDGET_SPANS,
  type LifeWidgetChart,
  type LifeWidgetKind,
  type LifeWidgetSpan,
} from '@/database/entities';
import { isSet, trim } from './life-text';

/** How many dashboards a writer keeps. */
export const LIFE_DASHBOARD_LIMIT = 10;
/** How many widgets one dashboard holds. */
export const LIFE_WIDGET_LIMIT = 20;
export const LIFE_DASHBOARD_NAME_MAX_LENGTH = 50;
/** The heaviest an area or a metric counts in its score; 0 leaves it out. */
export const LIFE_SCORE_WEIGHT_MAX = 10;

/** How much an area counts in the life score, or a metric in its area's score (ADR 0029 › Area scores and dashboards). */
export function ScoreWeightProperty(description: string): PropertyDecorator {
  return applyDecorators(
    ApiProperty({ type: Number, required: false, minimum: 0, maximum: LIFE_SCORE_WEIGHT_MAX, example: 1, description }),
    IsOptional(),
    StrictInt(),
    Min(0),
    Max(LIFE_SCORE_WEIGHT_MAX),
  );
}

/** The score weight as answered. */
export const ScoreWeightResponse = (description: string): PropertyDecorator =>
  ApiProperty({ type: Number, minimum: 0, maximum: LIFE_SCORE_WEIGHT_MAX, example: 1, description });

const optionalId = (description: string) => applyDecorators(
  ApiProperty({ type: Number, nullable: true, required: false, example: 12, description }),
  IsOptional(),
  ValidateIf(isSet),
  StrictInt(),
);

/**
 * A widget of a dashboard (ADR 0029 › Area scores and dashboards): what it shows and, by its kind, the metric or log it
 * shows, how it draws and over which periods.
 */
export class CreateLifeWidgetDto {
  @ApiProperty({
    enum: LIFE_WIDGET_KINDS,
    example: 'metric',
    description: 'A metric’s chart (`metric`) or latest value (`latest`), the area and life scores (`scores`), the wheel of life (`wheel`), '
      + 'a log’s latest items (`log`), the goals, the habits’ streaks, the journal’s writing activity and moods, '
      + 'the life events (`events`: the latest ones and the year’s achievements and misfortunes), '
      + 'or the journal’s tags (`tags`: the most used over the last twelve months)',
  })
  @IsIn(LIFE_WIDGET_KINDS)
  kind!: LifeWidgetKind;

  @optionalId('A metric of yours holding numbers, for a `metric` or `latest` widget; null for the other kinds')
  metricId?: number | null;

  @optionalId('A log of yours, for a `log` widget; null for the other kinds')
  logId?: number | null;

  @ApiProperty({
    enum: LIFE_WIDGET_CHARTS,
    nullable: true,
    required: false,
    example: 'line',
    description: 'How a `metric` or `scores` widget draws: lines, bars, stacked bars (`scores` widget), pie chart, heatmap (a metric tracked quarterly or more often), or calendar (a daily metric); null for the other kinds',
  })
  @IsOptional()
  @ValidateIf(isSet)
  @IsIn(LIFE_WIDGET_CHARTS)
  chart?: LifeWidgetChart | null;

  @ApiProperty({
    enum: LIFE_WIDGET_SPANS,
    nullable: true,
    required: false,
    example: 'month',
    description: 'The periods a `scores` widget reads (the last 12 months, the last 8 quarters, or every year) and a `wheel` widget '
      + 'compares (this one and the one before); null for the other kinds',
  })
  @IsOptional()
  @ValidateIf(isSet)
  @IsIn(LIFE_WIDGET_SPANS)
  span?: LifeWidgetSpan | null;
}

/** The fields to change; the widget is checked again as a whole, and naming a new kind replaces what it shows. */
export class UpdateLifeWidgetDto extends PartialType(CreateLifeWidgetDto) {}

export class CreateLifeDashboardDto {
  @ApiProperty({ example: 'Overview', minLength: 1, maxLength: LIFE_DASHBOARD_NAME_MAX_LENGTH })
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(LIFE_DASHBOARD_NAME_MAX_LENGTH)
  name!: string;

  @ApiProperty({ type: [CreateLifeWidgetDto], required: false, maxItems: LIFE_WIDGET_LIMIT, description: 'Its first widgets, in their order' })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(LIFE_WIDGET_LIMIT)
  @ValidateNested({ each: true })
  @Type(() => CreateLifeWidgetDto)
  widgets?: CreateLifeWidgetDto[];
}

export class UpdateLifeDashboardDto {
  @ApiProperty({ example: 'Money', minLength: 1, maxLength: LIFE_DASHBOARD_NAME_MAX_LENGTH })
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(LIFE_DASHBOARD_NAME_MAX_LENGTH)
  name!: string;
}

export class LifeWidgetResponseDto {
  @ApiProperty({ example: 5 })
  id!: number;

  @ApiProperty({ example: 2 })
  dashboardId!: number;

  @ApiProperty({ enum: LIFE_WIDGET_KINDS, example: 'metric' })
  kind!: LifeWidgetKind;

  @ApiProperty({ type: Number, nullable: true, example: 12 })
  metricId!: number | null;

  @ApiProperty({ type: Number, nullable: true, example: null })
  logId!: number | null;

  @ApiProperty({ enum: LIFE_WIDGET_CHARTS, nullable: true, example: 'line' })
  chart!: LifeWidgetChart | null;

  @ApiProperty({ enum: LIFE_WIDGET_SPANS, nullable: true, example: null })
  span!: LifeWidgetSpan | null;

  @ApiProperty({ example: 0, description: 'Its place on the dashboard, from 0' })
  position!: number;
}

export class LifeDashboardResponseDto {
  @ApiProperty({ example: 2 })
  id!: number;

  @ApiProperty({ example: 'Overview' })
  name!: string;

  @ApiProperty({ example: 0, description: 'Its place among the writer’s dashboards, from 0' })
  position!: number;

  @ApiProperty({ type: [LifeWidgetResponseDto], description: 'In their order' })
  widgets!: LifeWidgetResponseDto[];
}

export class LifeDashboardListResponseDto {
  @ApiProperty({ type: [LifeDashboardResponseDto], description: 'In the writer’s order' })
  dashboards!: LifeDashboardResponseDto[];

  @ApiProperty({ example: LIFE_DASHBOARD_LIMIT, description: 'How many dashboards a writer keeps' })
  limit!: number;

  @ApiProperty({ example: LIFE_WIDGET_LIMIT, description: 'How many widgets a dashboard holds' })
  widgetLimit!: number;
}
