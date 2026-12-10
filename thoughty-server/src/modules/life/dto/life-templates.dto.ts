import { applyDecorators } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsIn, IsOptional, IsString, Matches, MaxLength, Min, MinLength, ValidateNested } from 'class-validator';
import { StrictInt } from '@/common/validation';
import { LIFE_METRIC_DIRECTIONS, type LifeMetricDirection } from '@/database/entities';
import { LIFE_TEMPLATE_LANGUAGES, type LifeTemplateLanguage } from '../life-template-catalog';
import { LIFE_AREA_LIMIT, LIFE_SUB_AREA_LIMIT } from './life-areas.dto';
import { LIFE_SCALE_LIMIT } from './life-scales.dto';
import { LIFE_LOG_FIELD_API_TYPES, LIFE_LOG_LIMIT, type LifeLogFieldApiType } from './life-logs.dto';
import {
  LIFE_METRIC_API_FREQUENCIES,
  LIFE_METRIC_API_TYPES,
  LIFE_METRIC_LIMIT,
  LIFE_METRIC_NAME_MAX_LENGTH,
  LifeMetricLabelDto,
  type LifeMetricApiFrequency,
  type LifeMetricApiType,
} from './life-metrics.dto';
import { trim } from './life-text';

/** The metrics the writer adds by name to an area while applying a template. */
export const LIFE_TEMPLATE_NEW_METRIC_LIMIT = 20;
/** The types a metric of the writer's own can take while applying: those with nothing else to set. */
export const LIFE_TEMPLATE_NEW_METRIC_TYPES = ['rating', 'number'] as const satisfies readonly LifeMetricApiType[];
const KEY = /^[a-z0-9-]{1,40}$/;

export class LifeTemplatesQueryDto {
  @ApiProperty({ enum: LIFE_TEMPLATE_LANGUAGES, required: false, example: 'en', description: 'The language the templates are written in; English when left out' })
  @IsOptional()
  @IsIn(LIFE_TEMPLATE_LANGUAGES)
  language?: LifeTemplateLanguage;
}

/** `POST /api/life/templates/ready-log`: a ready-made log to add to one of the writer's areas. */
export class AddLifeReadyLogDto {
  @ApiProperty({ example: 1, minimum: 1 })
  @StrictInt()
  @Min(1)
  areaId!: number;

  @ApiProperty({ example: 'films', maxLength: 50, description: 'The ready-made log’s key, as the catalogue lists it' })
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  key!: string;

  @ApiProperty({ enum: LIFE_TEMPLATE_LANGUAGES, example: 'en', description: 'The language its name and fields are written in' })
  @IsIn(LIFE_TEMPLATE_LANGUAGES)
  language!: LifeTemplateLanguage;
}

/** Where a template's log metric reads from: a log of the catalogue by its names in this language, and the field it sums. */
export class LifeTemplateMetricLogDto {
  @ApiProperty({ example: 'Travels', description: 'The name of the catalogue area holding the log' })
  area!: string;

  @ApiProperty({ example: 'Trips', description: 'The log’s name' })
  log!: string;

  @ApiProperty({ type: String, nullable: true, example: 'Expenses', description: 'The number or amount field summed; null to count the items' })
  field!: string | null;
}

export class LifeTemplateMetricDto {
  @ApiProperty({ example: 'happiness', description: 'Its key in the catalogue' })
  key!: string;

  @ApiProperty({ example: 'Happiness' })
  name!: string;

  @ApiProperty({ type: String, nullable: true, example: '5 is a month you would live again, 1 one you would rather forget.' })
  helpText!: string | null;

  @ApiProperty({ type: String, nullable: true, example: null, description: 'The key of the area’s sub-area it goes in' })
  subArea!: string | null;

  @ApiProperty({ enum: LIFE_METRIC_API_TYPES, example: 'rating' })
  type!: LifeMetricApiType;

  @ApiProperty({ enum: LIFE_METRIC_API_FREQUENCIES, example: 'month' })
  frequency!: LifeMetricApiFrequency;

  @ApiProperty({ enum: LIFE_METRIC_DIRECTIONS, example: 'higher' })
  direction!: LifeMetricDirection;

  @ApiProperty({ type: Number, format: 'double', nullable: true, example: 1 })
  minValue!: number | null;

  @ApiProperty({ type: Number, format: 'double', nullable: true, example: 5 })
  maxValue!: number | null;

  @ApiProperty({ type: String, nullable: true, example: null, description: 'A number’s unit, or a duration’s unit of time' })
  unit!: string | null;

  @ApiProperty({ type: [LifeMetricLabelDto], description: 'A rating’s words or a choice’s options, by value' })
  labels!: LifeMetricLabelDto[];

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'Quality',
    description: 'A rating’s shared scale: applying adds it to the writer’s scale presets (or uses theirs of this name and range) and the rating follows it',
  })
  scale!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'ratio([Savings], [Income]) * 100',
    description: 'A formula’s formula, its references by name in brackets as the editor shows them (ADR 0031); null for the other types',
  })
  formula!: string | null;

  @ApiProperty({ type: [String], example: [], description: 'The keys of the area’s metrics a formula reads: choosing it chooses them too' })
  inputs!: string[];

  @ApiProperty({
    type: LifeTemplateMetricLogDto,
    nullable: true,
    description: 'A log metric’s log, in this area or another: applying reads the writer’s log of these names (a number they type in, without one); null for the other types',
  })
  log!: LifeTemplateMetricLogDto | null;

  @ApiProperty({ type: [Number], example: [1, 3, 5], description: 'The days of the week its typical week plans it on (1 for Monday to 7 for Sunday), such as a workout program’s; empty for none' })
  plannedDays!: number[];
}

export class LifeTemplateSubAreaDto {
  @ApiProperty({ example: 'outlook' })
  key!: string;

  @ApiProperty({ example: 'Outlook' })
  name!: string;
}

export class LifeTemplateLogFieldDto {
  @ApiProperty({ example: 'country' })
  key!: string;

  @ApiProperty({ example: 'Country' })
  name!: string;

  @ApiProperty({ enum: LIFE_LOG_FIELD_API_TYPES, example: 'text' })
  type!: LifeLogFieldApiType;

  @ApiProperty({ type: Number, format: 'double', nullable: true, example: null })
  minValue!: number | null;

  @ApiProperty({ type: Number, format: 'double', nullable: true, example: null })
  maxValue!: number | null;

  @ApiProperty({ type: String, nullable: true, example: null, description: 'A number’s unit, or an amount’s currency' })
  unit!: string | null;

  @ApiProperty({ type: [LifeMetricLabelDto], description: 'A rating’s words or a choice’s options, by value' })
  labels!: LifeMetricLabelDto[];
}

export class LifeTemplateLogDto {
  @ApiProperty({ example: 'trips', description: 'Its key in the catalogue' })
  key!: string;

  @ApiProperty({ example: 'Trips' })
  name!: string;

  @ApiProperty({ example: '🧳' })
  icon!: string;

  @ApiProperty({ type: [LifeTemplateLogFieldDto] })
  fields!: LifeTemplateLogFieldDto[];
}

export class LifeTemplateAreaDto {
  @ApiProperty({ example: 'life', description: 'Its key in the catalogue' })
  key!: string;

  @ApiProperty({ example: 'Life' })
  name!: string;

  @ApiProperty({ example: '🌱' })
  icon!: string;

  @ApiProperty({ example: '#2A9D8F' })
  color!: string;

  @ApiProperty({ example: 'How life feels overall, month by month' })
  description!: string;

  @ApiProperty({ type: [LifeTemplateSubAreaDto] })
  subAreas!: LifeTemplateSubAreaDto[];

  @ApiProperty({ type: [LifeTemplateMetricDto] })
  metrics!: LifeTemplateMetricDto[];

  @ApiProperty({ type: [LifeTemplateLogDto], description: 'Its ready-made logs, each with its fields' })
  logs!: LifeTemplateLogDto[];
}

export class LifeTemplateAreaChoiceDto {
  @ApiProperty({ example: 'life', description: 'An area’s key in the catalogue' })
  @IsString()
  @Matches(KEY)
  key!: string;

  @ApiProperty({ type: [String], example: ['happiness'], description: 'The keys of the area’s metrics chosen' })
  @IsArray()
  @ArrayMaxSize(LIFE_METRIC_LIMIT)
  @IsString({ each: true })
  @Matches(KEY, { each: true })
  metrics!: string[];

  @ApiProperty({ type: [String], required: false, example: ['trips'], description: 'The keys of the area’s logs chosen; none when left out' })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(LIFE_LOG_LIMIT)
  @IsString({ each: true })
  @Matches(KEY, { each: true })
  logs?: string[];
}

export class LifeTemplateDto {
  @ApiProperty({ example: 'life-basics' })
  key!: string;

  @ApiProperty({ example: 'Life basics' })
  name!: string;

  @ApiProperty({ example: '🌱' })
  icon!: string;

  @ApiProperty({ example: 'Happiness each month and your outlook each year.' })
  description!: string;

  @ApiProperty({ type: [LifeTemplateAreaChoiceDto], description: 'The areas it adds, each with the metrics and logs it adds in it' })
  areas!: LifeTemplateAreaChoiceDto[];
}

export class LifeTemplateListResponseDto {
  @ApiProperty({ example: 1, description: 'The catalogue’s version, raised when a template changes' })
  version!: number;

  @ApiProperty({ type: [LifeTemplateAreaDto], description: 'Every area a template can add, with every metric it offers' })
  areas!: LifeTemplateAreaDto[];

  @ApiProperty({ type: [LifeTemplateLogDto], description: 'Every ready-made log an area can take on its own: those of the areas above, then those of none' })
  readyLogs!: LifeTemplateLogDto[];

  @ApiProperty({ type: [LifeTemplateDto], description: 'The ready-made choices of those areas and metrics' })
  templates!: LifeTemplateDto[];
}

export class NewLifeTemplateMetricDto {
  @ApiProperty({ example: 'Gratitude', minLength: 1, maxLength: LIFE_METRIC_NAME_MAX_LENGTH })
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(LIFE_METRIC_NAME_MAX_LENGTH)
  name!: string;

  @ApiProperty({ enum: LIFE_TEMPLATE_NEW_METRIC_TYPES, example: 'rating', description: 'A rating from 1 to 5, or a number' })
  @IsIn(LIFE_TEMPLATE_NEW_METRIC_TYPES)
  type!: (typeof LIFE_TEMPLATE_NEW_METRIC_TYPES)[number];

  @ApiProperty({ enum: LIFE_METRIC_API_FREQUENCIES, example: 'month' })
  @IsIn(LIFE_METRIC_API_FREQUENCIES)
  frequency!: LifeMetricApiFrequency;
}

export class ApplyLifeTemplateAreaDto extends LifeTemplateAreaChoiceDto {
  @ApiProperty({ type: [NewLifeTemplateMetricDto], required: false, description: 'Metrics of the writer’s own to add to the area' })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(LIFE_TEMPLATE_NEW_METRIC_LIMIT)
  @ValidateNested({ each: true })
  @Type(() => NewLifeTemplateMetricDto)
  newMetrics?: NewLifeTemplateMetricDto[];
}

/**
 * The areas and metrics of the catalogue to add, in the language they are written in. Applying merges by name: an
 * area, sub-area or metric the writer already has (in any case) is kept as it is and only what is missing is added.
 */
export class ApplyLifeTemplateDto {
  @ApiProperty({ enum: LIFE_TEMPLATE_LANGUAGES, example: 'en' })
  @IsIn(LIFE_TEMPLATE_LANGUAGES)
  language!: LifeTemplateLanguage;

  @ApiProperty({ type: [ApplyLifeTemplateAreaDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(LIFE_AREA_LIMIT)
  @ValidateNested({ each: true })
  @Type(() => ApplyLifeTemplateAreaDto)
  areas!: ApplyLifeTemplateAreaDto[];
}

const ids = (example: number[], description: string, max: number) =>
  applyDecorators(ApiProperty({ type: [Number], example, description }), IsArray(), ArrayMaxSize(max), StrictInt({ each: true }));

/** What applying added, to take back (only what is still empty is removed). */
export class LifeTemplateAddedDto {
  @ids([3], 'Areas it created', LIFE_AREA_LIMIT)
  areaIds!: number[];

  @ids([7], 'Sub-areas it created', LIFE_AREA_LIMIT * LIFE_SUB_AREA_LIMIT)
  subAreaIds!: number[];

  @ids([12, 13], 'Metrics it created', LIFE_AREA_LIMIT * LIFE_METRIC_LIMIT)
  metricIds!: number[];

  @ids([2], 'Scale presets it created', LIFE_SCALE_LIMIT)
  scaleIds!: number[];

  @ids([4], 'Logs it created, with their fields', LIFE_AREA_LIMIT * LIFE_LOG_LIMIT)
  logIds!: number[];
}

export class LifeTemplateApplyResponseDto extends LifeTemplateAddedDto {
  @ApiProperty({ example: 1, description: 'Areas chosen that the writer already had: missing metrics were added to them' })
  keptAreas!: number;

  @ApiProperty({ example: 2, description: 'Metrics chosen that the writer already had, left as they are' })
  keptMetrics!: number;

  @ApiProperty({ example: 0, description: 'Logs chosen that the writer already had in the area, left as they are' })
  keptLogs!: number;
}

export class LifeTemplateUndoResponseDto {
  @ApiProperty({ example: 1 })
  removedAreas!: number;

  @ApiProperty({ example: 1 })
  removedSubAreas!: number;

  @ApiProperty({ example: 2 })
  removedMetrics!: number;

  @ApiProperty({ example: 1, description: 'Scale presets it created that no metric uses any more' })
  removedScales!: number;

  @ApiProperty({ example: 1, description: 'Logs it created that hold no item' })
  removedLogs!: number;

  @ApiProperty({ example: 0, description: 'Metrics kept because values were recorded in them since' })
  keptMetrics!: number;

  @ApiProperty({ example: 0, description: 'Logs kept because items were added to them since' })
  keptLogs!: number;
}
