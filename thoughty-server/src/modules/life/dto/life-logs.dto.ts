import { ApiProperty, PartialType } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsIn, IsOptional, IsString, Max, MaxLength, Min, MinLength, ValidateIf, ValidateNested } from 'class-validator';
import { StrictBoolean, StrictInt, StrictNumber } from '@/common/validation';
import { LIFE_LOG_ITEM_STATUSES, LIFE_LOG_REPEATS, type LifeLogFieldType, type LifeLogItemStatus, type LifeLogRepeat } from '@/database/entities';
import { LifeDateProperty } from './life-dates';
import {
  LIFE_METRIC_UNIT_MAX_LENGTH,
  LIFE_NUMBER_LIMIT,
  LIFE_TEXT_VALUE_MAX_LENGTH,
  LifeMetricLabelDto,
  LifeMetricResponseDto,
  MAX_RATING_SCALE_SPAN,
} from './life-metrics.dto';
import { isSet, optionalText, trim } from './life-text';

/**
 * The field types built so far (ADR 0029 › Logs): a rating, a number, a duration, yes or no, a choice, how often
 * (frequency), a trend and a text as metrics have them, and a day, an amount of money (in the field's currency) and a
 * link. The database already takes the others the epic plans (a span of days, a place, people).
 */
export const LIFE_LOG_FIELD_API_TYPES = [
  'rating',
  'number',
  'duration',
  'boolean',
  'choice',
  'frequency',
  'trend',
  'text',
  'date',
  'money',
  'link',
] as const satisfies readonly LifeLogFieldType[];
export type LifeLogFieldApiType = (typeof LIFE_LOG_FIELD_API_TYPES)[number];
/** How many logs one area holds, archived ones included. */
export const LIFE_LOG_LIMIT = 20;
/** How many fields one log holds. */
export const LIFE_LOG_FIELD_LIMIT = 30;
/** How many items one log holds. */
export const LIFE_LOG_ITEM_LIMIT = 5000;
export const LIFE_LOG_NAME_MAX_LENGTH = 80;
export const LIFE_LOG_ICON_MAX_LENGTH = 16;
export const LIFE_LOG_ITEM_TITLE_MAX_LENGTH = 200;

const bound = (description: string) =>
  ApiProperty({ type: Number, format: 'double', nullable: true, required: false, example: 1, description });

export class CreateLifeLogFieldDto {
  @ApiProperty({ example: 'Country', minLength: 1, maxLength: LIFE_LOG_NAME_MAX_LENGTH })
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(LIFE_LOG_NAME_MAX_LENGTH)
  name!: string;

  @ApiProperty({ enum: LIFE_LOG_FIELD_API_TYPES, example: 'text' })
  @IsIn(LIFE_LOG_FIELD_API_TYPES)
  type!: LifeLogFieldApiType;

  @bound('A rating’s lowest value (1 when left out), whole; a number’s or an amount’s is optional; the other types have none')
  @IsOptional()
  @ValidateIf(isSet)
  @StrictNumber()
  @Min(-LIFE_NUMBER_LIMIT)
  @Max(LIFE_NUMBER_LIMIT)
  minValue?: number | null;

  @bound('A rating’s highest value (5 when left out), whole; a number’s or an amount’s is optional')
  @IsOptional()
  @ValidateIf(isSet)
  @StrictNumber()
  @Min(-LIFE_NUMBER_LIMIT)
  @Max(LIFE_NUMBER_LIMIT)
  maxValue?: number | null;

  @ApiProperty({
    type: String,
    nullable: true,
    required: false,
    example: '€',
    maxLength: LIFE_METRIC_UNIT_MAX_LENGTH,
    description: 'A number’s unit, a duration’s unit of time (`minutes`, `hours`, `days`, `weeks`, `months`, `years`), or an amount’s currency; the other types have none',
  })
  @IsOptional()
  @Transform(optionalText)
  @ValidateIf(isSet)
  @IsString()
  @MaxLength(LIFE_METRIC_UNIT_MAX_LENGTH)
  unit?: string | null;

  @ApiProperty({
    type: [LifeMetricLabelDto],
    required: false,
    description: 'A rating’s words for some values of its scale, one each; a choice’s options (2 to 20), each with its own key; the other types have none',
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(MAX_RATING_SCALE_SPAN + 1)
  @ValidateNested({ each: true })
  @Type(() => LifeMetricLabelDto)
  labels?: LifeMetricLabelDto[];
}

/** A field's name and definition to change; its type stays as it is once an item fills it (`409 LIFE_LOG_FIELD_HAS_VALUES`). */
export class UpdateLifeLogFieldDto extends PartialType(CreateLifeLogFieldDto) {}

export class CreateLifeLogDto {
  @ApiProperty({ example: 'Trips', minLength: 1, maxLength: LIFE_LOG_NAME_MAX_LENGTH })
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(LIFE_LOG_NAME_MAX_LENGTH)
  name!: string;

  @ApiProperty({ type: String, nullable: true, required: false, example: '✈️', maxLength: LIFE_LOG_ICON_MAX_LENGTH, description: 'An emoji' })
  @IsOptional()
  @Transform(optionalText)
  @ValidateIf(isSet)
  @IsString()
  @MaxLength(LIFE_LOG_ICON_MAX_LENGTH)
  icon?: string | null;

  @ApiProperty({ type: [CreateLifeLogFieldDto], required: false, description: `Its first fields, in order (${LIFE_LOG_FIELD_LIMIT} at most)` })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(LIFE_LOG_FIELD_LIMIT)
  @ValidateNested({ each: true })
  @Type(() => CreateLifeLogFieldDto)
  fields?: CreateLifeLogFieldDto[];
}

export class UpdateLifeLogDto {
  @ApiProperty({ required: false, example: 'Trips', minLength: 1, maxLength: LIFE_LOG_NAME_MAX_LENGTH })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(LIFE_LOG_NAME_MAX_LENGTH)
  name?: string;

  @ApiProperty({ type: String, nullable: true, required: false, example: '✈️', maxLength: LIFE_LOG_ICON_MAX_LENGTH })
  @IsOptional()
  @Transform(optionalText)
  @ValidateIf(isSet)
  @IsString()
  @MaxLength(LIFE_LOG_ICON_MAX_LENGTH)
  icon?: string | null;

  @ApiProperty({ required: false, description: 'True archives the log (its items are kept as they are), false opens it again' })
  @IsOptional()
  @StrictBoolean()
  archived?: boolean;
}

export class LifeLogFieldResponseDto {
  @ApiProperty({ example: 31 })
  id!: number;

  @ApiProperty({ example: 4 })
  logId!: number;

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

  @ApiProperty({ example: 0, description: 'Its place in the log, from 0' })
  position!: number;
}

export class LifeLogResponseDto {
  @ApiProperty({ example: 4 })
  id!: number;

  @ApiProperty({ example: 3 })
  areaId!: number;

  @ApiProperty({ example: 'Trips' })
  name!: string;

  @ApiProperty({ type: String, nullable: true, example: '✈️' })
  icon!: string | null;

  @ApiProperty({ example: 0, description: 'Its place in the area, from 0' })
  position!: number;

  @ApiProperty({ example: false })
  archived!: boolean;

  @ApiProperty({ example: 12, description: 'How many items it holds' })
  itemCount!: number;

  @ApiProperty({ type: [LifeLogFieldResponseDto], description: 'In their order' })
  fields!: LifeLogFieldResponseDto[];
}

export class LifeLogLimitsDto {
  @ApiProperty({ example: LIFE_LOG_LIMIT, description: 'Logs per area' })
  logs!: number;

  @ApiProperty({ example: LIFE_LOG_FIELD_LIMIT, description: 'Fields per log' })
  fields!: number;

  @ApiProperty({ example: LIFE_LOG_ITEM_LIMIT, description: 'Items per log' })
  items!: number;
}

export class LifeLogListResponseDto {
  @ApiProperty({ type: [LifeLogResponseDto], description: 'The area’s logs in their order, archived ones included' })
  logs!: LifeLogResponseDto[];

  @ApiProperty({ type: LifeLogLimitsDto })
  limits!: LifeLogLimitsDto;
}

/** One field's value for an item, as sent: a number or a choice's key, a text or a link, or a day; none of them clears it. */
export class LifeLogItemValueInputDto {
  @ApiProperty({ example: 31 })
  @StrictInt()
  fieldId!: number;

  @ApiProperty({
    type: Number,
    format: 'double',
    nullable: true,
    required: false,
    example: 4,
    description: 'Up to 6 decimals: a whole value of a rating’s scale, a number or an amount within its range, 1 for yes and 0 for no, or a choice’s option key',
  })
  @IsOptional()
  @ValidateIf(isSet)
  @StrictNumber()
  @Min(-LIFE_NUMBER_LIMIT)
  @Max(LIFE_NUMBER_LIMIT)
  value?: number | null;

  @ApiProperty({ type: String, nullable: true, required: false, example: 'Porto, Lisbon', maxLength: LIFE_TEXT_VALUE_MAX_LENGTH, description: 'A text’s words, or a link (`http` or `https`), trimmed' })
  @IsOptional()
  @Transform(optionalText)
  @ValidateIf(isSet)
  @IsString()
  @MaxLength(LIFE_TEXT_VALUE_MAX_LENGTH)
  text?: string | null;

  @LifeDateProperty('A date field’s day')
  date?: string | null;
}

export class CreateLifeLogItemDto {
  @ApiProperty({ example: 'Lisbon', minLength: 1, maxLength: LIFE_LOG_ITEM_TITLE_MAX_LENGTH })
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(LIFE_LOG_ITEM_TITLE_MAX_LENGTH)
  title!: string;

  @ApiProperty({ enum: LIFE_LOG_ITEM_STATUSES, required: false, example: 'done', description: 'Done when left out' })
  @IsOptional()
  @IsIn(LIFE_LOG_ITEM_STATUSES)
  status?: LifeLogItemStatus;

  @LifeDateProperty('The day it happened or began; null for none yet')
  occurredOn?: string | null;

  @LifeDateProperty('The last day of an item that lasted (needs `occurredOn`, not before it); null for one day')
  endedOn?: string | null;

  @ApiProperty({ enum: LIFE_LOG_REPEATS, nullable: true, required: false, example: 'month', description: 'How often it comes back (needs `occurredOn`): the server adds a copy, with its fields, on each day it falls on up to the writer’s today; null for never' })
  @IsOptional()
  @IsIn(LIFE_LOG_REPEATS)
  repeatEvery?: LifeLogRepeat | null;

  @LifeDateProperty('The last day a copy may fall on (needs `repeatEvery`, not before `occurredOn`); null for no end')
  repeatUntil?: string | null;

  @ApiProperty({ type: [String], required: false, maxItems: 20, example: ['travel'], description: 'The journal’s tags it carries: cleaned as an entry’s are (50 characters at most), each once; the list sent replaces the one it had' })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  @MaxLength(200, { each: true })
  tags?: string[];

  @ApiProperty({ type: [LifeLogItemValueInputDto], required: false, description: 'Its fields’ values, one per field at most' })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(LIFE_LOG_FIELD_LIMIT)
  @ValidateNested({ each: true })
  @Type(() => LifeLogItemValueInputDto)
  values?: LifeLogItemValueInputDto[];
}

/** What to change: the values sent replace those fields' values (one with none clears it); the others stay. */
export class UpdateLifeLogItemDto extends PartialType(CreateLifeLogItemDto) {}

export class LifeLogItemValueDto {
  @ApiProperty({ example: 31 })
  fieldId!: number;

  @ApiProperty({ type: Number, format: 'double', nullable: true, example: null, description: 'A number, an amount, a rating, yes (1) or no (0), or a choice’s key' })
  value!: number | null;

  @ApiProperty({ type: String, nullable: true, example: 'Portugal', description: 'A text’s words or a link' })
  text!: string | null;

  @ApiProperty({ type: String, format: 'date', nullable: true, example: null, description: 'A date field’s day' })
  date!: string | null;
}

export class LifeLogItemResponseDto {
  @ApiProperty({ example: 120 })
  id!: number;

  @ApiProperty({ example: 4 })
  logId!: number;

  @ApiProperty({ example: 'Lisbon' })
  title!: string;

  @ApiProperty({ enum: LIFE_LOG_ITEM_STATUSES, example: 'done' })
  status!: LifeLogItemStatus;

  @ApiProperty({ type: String, format: 'date', nullable: true, example: '2024-05-10' })
  occurredOn!: string | null;

  @ApiProperty({ type: String, format: 'date', nullable: true, example: '2024-05-14' })
  endedOn!: string | null;

  @ApiProperty({ enum: LIFE_LOG_REPEATS, nullable: true, example: null, description: 'How often it comes back; null for never' })
  repeatEvery!: LifeLogRepeat | null;

  @ApiProperty({ type: String, format: 'date', nullable: true, example: null, description: 'The last day a copy may fall on; null for no end' })
  repeatUntil!: string | null;

  @ApiProperty({ type: [String], example: ['travel'], description: 'The journal’s tags it carries' })
  tags!: string[];

  @ApiProperty({ type: [LifeLogItemValueDto], description: 'The fields it fills, in the log’s order; a field left empty is not listed' })
  values!: LifeLogItemValueDto[];

  @ApiProperty({ example: '2026-12-05T10:00:00.000Z' })
  createdAt!: Date;

  @ApiProperty({ example: '2026-12-05T10:00:00.000Z' })
  updatedAt!: Date;
}

export class LifeLogItemListResponseDto {
  @ApiProperty({ type: [LifeLogItemResponseDto], description: 'Every item of the log, the latest day first, items without a day last by title' })
  items!: LifeLogItemResponseDto[];
}

/** What a formula or a log metric can read, across every area of the writer's. */
export class LifeInputsResponseDto {
  @ApiProperty({ type: [LifeMetricResponseDto], description: 'Every metric of every area, archived ones included, by area and in the writer’s order' })
  metrics!: LifeMetricResponseDto[];

  @ApiProperty({ type: [LifeLogResponseDto], description: 'Every log of every area with its fields, archived ones included, by area and in their order' })
  logs!: LifeLogResponseDto[];
}
