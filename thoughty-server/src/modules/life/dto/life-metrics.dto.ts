import { ApiProperty, PartialType } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsIn, IsOptional, IsString, Max, MaxLength, Min, MinLength, ValidateIf, ValidateNested } from 'class-validator';
import { StrictBoolean, StrictInt, StrictNumber } from '@/common/validation';
import {
  LIFE_METRIC_DIRECTIONS,
  type LifeMetricDirection,
  type LifeMetricFrequency,
  type LifeMetricType,
} from '@/database/entities';
import { isSet, optionalText, trim } from './life-text';
import { LifeAreaResponseDto, LifeSubAreaResponseDto } from './life-areas.dto';

/** The metric types built so far (ADR 0029); the database already takes the others the epic plans. */
export const LIFE_METRIC_API_TYPES = ['rating', 'number'] as const satisfies readonly LifeMetricType[];
/** The frequencies built so far: one value a month or a year. */
export const LIFE_METRIC_API_FREQUENCIES = ['month', 'year'] as const satisfies readonly LifeMetricFrequency[];
/** How many metrics one area can hold, archived ones included. */
export const LIFE_METRIC_LIMIT = 100;
export const LIFE_METRIC_NAME_MAX_LENGTH = 80;
export const LIFE_METRIC_HELP_MAX_LENGTH = 500;
export const LIFE_METRIC_UNIT_MAX_LENGTH = 20;
export const LIFE_METRIC_LABEL_MAX_LENGTH = 40;
/** A rating's scale when none is given: 1 to 5. */
export const DEFAULT_RATING_SCALE = { min: 1, max: 5 } as const;
/** The widest rating scale, 0 to 100 for instance: one label at most for each of its values. */
export const MAX_RATING_SCALE_SPAN = 100;
/** The largest number a value or a bound may be, either side of zero. */
export const LIFE_NUMBER_LIMIT = 1_000_000_000_000;

export class LifeMetricLabelDto {
  @ApiProperty({ example: 5, description: 'A value of the rating’s scale' })
  @StrictInt()
  value!: number;

  @ApiProperty({ example: 'Excellent', minLength: 1, maxLength: LIFE_METRIC_LABEL_MAX_LENGTH })
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(LIFE_METRIC_LABEL_MAX_LENGTH)
  label!: string;
}

const bound = (description: string) =>
  ApiProperty({ type: Number, format: 'double', nullable: true, required: false, example: 1, description });

export class CreateLifeMetricDto {
  @ApiProperty({ example: 'Happiness', minLength: 1, maxLength: LIFE_METRIC_NAME_MAX_LENGTH })
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(LIFE_METRIC_NAME_MAX_LENGTH)
  name!: string;

  @ApiProperty({ enum: LIFE_METRIC_API_TYPES, example: 'rating' })
  @IsIn(LIFE_METRIC_API_TYPES)
  type!: (typeof LIFE_METRIC_API_TYPES)[number];

  @ApiProperty({ enum: LIFE_METRIC_API_FREQUENCIES, example: 'month' })
  @IsIn(LIFE_METRIC_API_FREQUENCIES)
  frequency!: (typeof LIFE_METRIC_API_FREQUENCIES)[number];

  @ApiProperty({ type: Number, nullable: true, required: false, example: 7, description: 'The area’s sub-area it is grouped under; null for none' })
  @IsOptional()
  @ValidateIf(isSet)
  @StrictInt()
  subAreaId?: number | null;

  @ApiProperty({ type: String, nullable: true, required: false, example: '5 = a great month', maxLength: LIFE_METRIC_HELP_MAX_LENGTH })
  @IsOptional()
  @Transform(optionalText)
  @ValidateIf(isSet)
  @IsString()
  @MaxLength(LIFE_METRIC_HELP_MAX_LENGTH)
  helpText?: string | null;

  @ApiProperty({ enum: LIFE_METRIC_DIRECTIONS, required: false, example: 'higher', description: 'Whether a higher value is better (`higher`, the default), worse (`lower`) or neither' })
  @IsOptional()
  @IsIn(LIFE_METRIC_DIRECTIONS)
  direction?: LifeMetricDirection;

  @bound('The lowest value: a rating’s scale starts there (1 when left out), whole; a number’s is optional')
  @IsOptional()
  @ValidateIf(isSet)
  @StrictNumber()
  @Min(-LIFE_NUMBER_LIMIT)
  @Max(LIFE_NUMBER_LIMIT)
  minValue?: number | null;

  @bound('The highest value: a rating’s scale ends there (5 when left out), whole; a number’s is optional')
  @IsOptional()
  @ValidateIf(isSet)
  @StrictNumber()
  @Min(-LIFE_NUMBER_LIMIT)
  @Max(LIFE_NUMBER_LIMIT)
  maxValue?: number | null;

  @ApiProperty({ type: String, nullable: true, required: false, example: 'kg', maxLength: LIFE_METRIC_UNIT_MAX_LENGTH, description: 'A number’s unit; a rating has none' })
  @IsOptional()
  @Transform(optionalText)
  @ValidateIf(isSet)
  @IsString()
  @MaxLength(LIFE_METRIC_UNIT_MAX_LENGTH)
  unit?: string | null;

  @ApiProperty({ type: [LifeMetricLabelDto], required: false, description: 'A rating’s words for some values of its scale, one each; a number has none' })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(MAX_RATING_SCALE_SPAN + 1)
  @ValidateNested({ each: true })
  @Type(() => LifeMetricLabelDto)
  labels?: LifeMetricLabelDto[];
}

/**
 * The fields to change, and whether the metric is archived. A change that would read its values differently (its
 * type, its frequency, or a range that leaves a value out) is refused while it has values (ADR 0029).
 */
export class UpdateLifeMetricDto extends PartialType(CreateLifeMetricDto) {
  @ApiProperty({ required: false, description: 'True archives the metric (its values are kept), false tracks it again' })
  @IsOptional()
  @StrictBoolean()
  archived?: boolean;
}

export class LifeMetricResponseDto {
  @ApiProperty({ example: 12 })
  id!: number;

  @ApiProperty({ example: 3 })
  areaId!: number;

  @ApiProperty({ type: Number, nullable: true, example: 7 })
  subAreaId!: number | null;

  @ApiProperty({ example: 'Happiness' })
  name!: string;

  @ApiProperty({ type: String, nullable: true, example: '5 = a great month' })
  helpText!: string | null;

  @ApiProperty({ enum: LIFE_METRIC_API_TYPES, example: 'rating' })
  type!: (typeof LIFE_METRIC_API_TYPES)[number];

  @ApiProperty({ enum: LIFE_METRIC_API_FREQUENCIES, example: 'month' })
  frequency!: (typeof LIFE_METRIC_API_FREQUENCIES)[number];

  @ApiProperty({ enum: LIFE_METRIC_DIRECTIONS, example: 'higher' })
  direction!: LifeMetricDirection;

  @ApiProperty({ type: Number, format: 'double', nullable: true, example: 1 })
  minValue!: number | null;

  @ApiProperty({ type: Number, format: 'double', nullable: true, example: 5 })
  maxValue!: number | null;

  @ApiProperty({ type: String, nullable: true, example: null })
  unit!: string | null;

  @ApiProperty({ type: [LifeMetricLabelDto], description: 'By value' })
  labels!: LifeMetricLabelDto[];

  @ApiProperty({ example: 0, description: 'Its place in the area, from 0' })
  position!: number;

  @ApiProperty({ example: false })
  archived!: boolean;

  @ApiProperty({ example: 24, description: 'How many periods hold a value (a number or not applicable)' })
  valueCount!: number;
}

export class LifeAreaLimitsDto {
  @ApiProperty({ example: 20 })
  subAreas!: number;

  @ApiProperty({ example: LIFE_METRIC_LIMIT })
  metrics!: number;
}

export class LifeAreaDetailResponseDto {
  @ApiProperty({ type: LifeAreaResponseDto })
  area!: LifeAreaResponseDto;

  @ApiProperty({ type: [LifeSubAreaResponseDto], description: 'In their order' })
  subAreas!: LifeSubAreaResponseDto[];

  @ApiProperty({ type: [LifeMetricResponseDto], description: 'In the writer’s order, archived metrics included' })
  metrics!: LifeMetricResponseDto[];

  @ApiProperty({ type: LifeAreaLimitsDto })
  limits!: LifeAreaLimitsDto;
}
