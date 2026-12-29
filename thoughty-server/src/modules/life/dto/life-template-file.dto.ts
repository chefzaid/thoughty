import { ApiProperty, ApiPropertyOptional, PickType } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsIn, IsOptional, IsString, MaxLength, Min, MinLength, ValidateIf, ValidateNested } from 'class-validator';
import { StrictInt } from '@/common/validation';
import { CreateLifeAreaDto, LIFE_AREA_LIMIT, LIFE_AREA_NAME_MAX_LENGTH, LIFE_SUB_AREA_LIMIT } from './life-areas.dto';
import { CreateLifeLogFieldDto, LIFE_LOG_FIELD_LIMIT, LIFE_LOG_ICON_MAX_LENGTH, LIFE_LOG_LIMIT, LIFE_LOG_NAME_MAX_LENGTH } from './life-logs.dto';
import { CreateLifeMetricDto, LIFE_METRIC_API_TYPES, LIFE_METRIC_LIMIT, type LifeMetricApiType } from './life-metrics.dto';
import { LIFE_SCALE_NAME_MAX_LENGTH } from './life-scales.dto';
import { isSet, optionalText, trim } from './life-text';

/** What a template file says it is, and its version (ADR 0029 › Setup templates). */
export const LIFE_TEMPLATE_FILE_FORMAT = 'thoughty-life-template';
export const LIFE_TEMPLATE_FILE_VERSION = 1;
/** The types a template file carries: every type but counters, whose tags and people are the writer's own. */
export const LIFE_TEMPLATE_FILE_METRIC_TYPES = LIFE_METRIC_API_TYPES.filter((type) => type !== 'counter') as Exclude<LifeMetricApiType, 'counter'>[];

/** A log metric's log, by the names of its area, the log and the field summed (none to count the items). */
export class LifeTemplateFileLogSourceDto {
  @ApiProperty({ example: 'Travels', maxLength: LIFE_AREA_NAME_MAX_LENGTH })
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(LIFE_AREA_NAME_MAX_LENGTH)
  area!: string;

  @ApiProperty({ example: 'Trips', maxLength: LIFE_LOG_NAME_MAX_LENGTH })
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(LIFE_LOG_NAME_MAX_LENGTH)
  log!: string;

  @ApiProperty({ type: String, nullable: true, example: 'Expenses', description: 'The field summed; null to count the items' })
  @IsOptional()
  @Transform(optionalText)
  @ValidateIf(isSet)
  @IsString()
  @MaxLength(LIFE_LOG_NAME_MAX_LENGTH)
  field!: string | null;
}

/** A metric of a template file: its definition, with what it refers to by name. */
export class LifeTemplateFileMetricDto extends PickType(CreateLifeMetricDto, ['name', 'helpText', 'direction', 'minValue', 'maxValue', 'unit', 'labels', 'plannedDays', 'formula', 'frequency'] as const) {
  @ApiProperty({ enum: LIFE_TEMPLATE_FILE_METRIC_TYPES, example: 'rating' })
  @IsIn(LIFE_TEMPLATE_FILE_METRIC_TYPES)
  type!: Exclude<LifeMetricApiType, 'counter'>;

  @ApiProperty({ type: String, nullable: true, example: 'Sleep', description: 'Its sub-area, by name; null for none' })
  @IsOptional()
  @Transform(optionalText)
  @ValidateIf(isSet)
  @IsString()
  @MaxLength(LIFE_AREA_NAME_MAX_LENGTH)
  subArea!: string | null;

  @ApiProperty({ type: String, nullable: true, example: 'Quality', description: 'A rating’s shared scale, by name: the writer’s scale preset of that name and range, added when they have none' })
  @IsOptional()
  @Transform(optionalText)
  @ValidateIf(isSet)
  @IsString()
  @MaxLength(LIFE_SCALE_NAME_MAX_LENGTH)
  scale!: string | null;

  @ApiProperty({ type: LifeTemplateFileLogSourceDto, nullable: true, description: 'A log metric’s log, by names; null for another type' })
  @IsOptional()
  @ValidateIf(isSet)
  @ValidateNested()
  @Type(() => LifeTemplateFileLogSourceDto)
  log!: LifeTemplateFileLogSourceDto | null;
}

/** A log of a template file: its name, icon and fields, without items. */
export class LifeTemplateFileLogDto {
  @ApiProperty({ example: 'Trips', maxLength: LIFE_LOG_NAME_MAX_LENGTH })
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(LIFE_LOG_NAME_MAX_LENGTH)
  name!: string;

  @ApiProperty({ type: String, nullable: true, example: '🧳', maxLength: LIFE_LOG_ICON_MAX_LENGTH })
  @IsOptional()
  @Transform(optionalText)
  @ValidateIf(isSet)
  @IsString()
  @MaxLength(LIFE_LOG_ICON_MAX_LENGTH)
  icon!: string | null;

  @ApiProperty({ type: [CreateLifeLogFieldDto], maxItems: LIFE_LOG_FIELD_LIMIT })
  @IsArray()
  @ArrayMaxSize(LIFE_LOG_FIELD_LIMIT)
  @ValidateNested({ each: true })
  @Type(() => CreateLifeLogFieldDto)
  fields!: CreateLifeLogFieldDto[];
}

/** An area of a template file: its name, look and description, sub-areas, metrics and logs, without any value or item. */
export class LifeTemplateFileAreaDto extends PickType(CreateLifeAreaDto, ['name', 'icon', 'color', 'description'] as const) {
  @ApiProperty({ type: [String], example: ['Sleep'], maxItems: LIFE_SUB_AREA_LIMIT, description: 'Its sub-areas, by name' })
  @IsArray()
  @ArrayMaxSize(LIFE_SUB_AREA_LIMIT)
  @IsString({ each: true })
  @MinLength(1, { each: true })
  @MaxLength(LIFE_AREA_NAME_MAX_LENGTH, { each: true })
  subAreas!: string[];

  @ApiProperty({ type: [LifeTemplateFileMetricDto], maxItems: LIFE_METRIC_LIMIT })
  @IsArray()
  @ArrayMaxSize(LIFE_METRIC_LIMIT)
  @ValidateNested({ each: true })
  @Type(() => LifeTemplateFileMetricDto)
  metrics!: LifeTemplateFileMetricDto[];

  @ApiProperty({ type: [LifeTemplateFileLogDto], maxItems: LIFE_LOG_LIMIT })
  @IsArray()
  @ArrayMaxSize(LIFE_LOG_LIMIT)
  @ValidateNested({ each: true })
  @Type(() => LifeTemplateFileLogDto)
  logs!: LifeTemplateFileLogDto[];
}

/**
 * A template file (ADR 0029 › Setup templates): a setup of areas, sub-areas, metrics and logs, by name and without any
 * value or item, made from a writer's own to share with others, and applied as the built-in templates are.
 */
export class LifeTemplateFileDto {
  @ApiProperty({ enum: [LIFE_TEMPLATE_FILE_FORMAT], example: LIFE_TEMPLATE_FILE_FORMAT })
  @IsIn([LIFE_TEMPLATE_FILE_FORMAT])
  format!: typeof LIFE_TEMPLATE_FILE_FORMAT;

  @ApiProperty({ enum: [LIFE_TEMPLATE_FILE_VERSION], example: LIFE_TEMPLATE_FILE_VERSION })
  @IsIn([LIFE_TEMPLATE_FILE_VERSION])
  version!: typeof LIFE_TEMPLATE_FILE_VERSION;

  @ApiProperty({ type: [LifeTemplateFileAreaDto], maxItems: LIFE_AREA_LIMIT })
  @IsArray()
  @ArrayMaxSize(LIFE_AREA_LIMIT)
  @ValidateNested({ each: true })
  @Type(() => LifeTemplateFileAreaDto)
  areas!: LifeTemplateFileAreaDto[];
}

/** `GET /api/life/templates/file`: one area's setup, one log on its own, or every tracked area's. */
export class LifeTemplateFileQueryDto {
  @ApiPropertyOptional({ example: 3, minimum: 1, description: 'One of the writer’s areas; every tracked area when left out' })
  @IsOptional()
  @StrictInt()
  @Min(1)
  areaId?: number;

  @ApiPropertyOptional({ example: 9, minimum: 1, description: 'One of the writer’s logs on its own (takes precedence over areaId)' })
  @IsOptional()
  @StrictInt()
  @Min(1)
  logId?: number;
}
