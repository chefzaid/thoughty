import { ApiProperty } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsOptional, IsString, Max, MaxLength, Min, MinLength, ValidateIf, ValidateNested } from 'class-validator';
import { StrictBoolean, StrictInt, StrictNumber } from '@/common/validation';
import { LIFE_MARKER_MAX_LENGTH, LIFE_NUMBER_LIMIT, LIFE_TEXT_VALUE_MAX_LENGTH } from './life-metrics.dto';
import { trim } from './life-text';

/** The most cells one request records: a pasted block, a fill, or a part of a spreadsheet import (ADR 0029 › Bringing history in). */
export const LIFE_VALUE_BATCH_LIMIT = 200;

/** Why a cell of a batch was not recorded; the others are recorded all the same. */
export const LIFE_VALUE_REFUSALS = [
  'LIFE_METRIC_NOT_FOUND',
  'LIFE_PERIOD_INVALID',
  'LIFE_METRIC_ARCHIVED',
  'LIFE_FORMULA_CALCULATED',
  'LIFE_COUNTER_COUNTED',
  'LIFE_MOOD_RECORDED',
  'LIFE_LOG_FED',
  'LIFE_VALUE_OUT_OF_RANGE',
  'VALIDATION_FAILED',
] as const;
export type LifeValueRefusalCode = (typeof LIFE_VALUE_REFUSALS)[number];

const PERIOD_DESCRIPTION = 'The period as the metric’s frequency names it: `YYYY-MM-DD` for a day or a week (the day it starts on), `YYYY-MM`, `YYYY-Qn` or `YYYY`';

function isGiven(value: unknown): boolean {
  return value !== null && value !== undefined;
}

/**
 * One period of one of the writer's metrics: a number (zero included) or a choice's option in `value`, a text metric's
 * words in `text`, or not applicable; none of them leaves the period without data.
 */
export class LifeValueCellDto {
  @ApiProperty({ example: 12 })
  @StrictInt()
  @Min(1)
  metricId!: number;

  @ApiProperty({ example: '2026-03', description: PERIOD_DESCRIPTION })
  @IsString()
  @MaxLength(10)
  period!: string;

  @ApiProperty({ type: Number, format: 'double', nullable: true, required: false, example: 4, description: 'As `PUT /api/life/metrics/{id}/values/{period}` takes it' })
  @IsOptional()
  @ValidateIf((cell: LifeValueCellDto) => isGiven(cell.value))
  @StrictNumber()
  @Min(-LIFE_NUMBER_LIMIT)
  @Max(LIFE_NUMBER_LIMIT)
  value?: number | null;

  @ApiProperty({ type: String, nullable: true, required: false, example: null, maxLength: LIFE_TEXT_VALUE_MAX_LENGTH, description: 'A text metric’s words, trimmed' })
  @IsOptional()
  @Transform(trim)
  @ValidateIf((cell: LifeValueCellDto) => isGiven(cell.text))
  @IsString()
  @MinLength(1)
  @MaxLength(LIFE_TEXT_VALUE_MAX_LENGTH)
  text?: string | null;

  @ApiProperty({ required: false, example: false, description: 'True: the period does not apply' })
  @IsOptional()
  @StrictBoolean()
  notApplicable?: boolean;

  @ApiProperty({
    type: String,
    nullable: true,
    required: false,
    example: 'breakup',
    maxLength: LIFE_MARKER_MAX_LENGTH,
    description: 'A marker on the period, typed after `|` in its cell: its words, trimmed, or empty for a marker without words; '
      + 'only beside a value, a text or not applicable. Null or left out for none',
  })
  @IsOptional()
  @Transform(trim)
  @ValidateIf((dto: { marker?: unknown }) => isGiven(dto.marker))
  @IsString()
  @MaxLength(LIFE_MARKER_MAX_LENGTH)
  marker?: string | null;

  @ApiProperty({
    type: Number,
    format: 'double',
    nullable: true,
    required: false,
    example: 0.5,
    description: 'Share of the period covered for a partial period (0.01 to 1; 1 or null means the full period). Only beside a recorded value, never with not applicable',
  })
  @IsOptional()
  @ValidateIf((dto: { coverage?: unknown }) => isGiven(dto.coverage))
  @StrictNumber()
  @Min(0.01)
  @Max(1)
  coverage?: number | null;
}

export class SetLifeValuesDto {
  @ApiProperty({
    type: [LifeValueCellDto],
    minItems: 1,
    maxItems: LIFE_VALUE_BATCH_LIMIT,
    description: `Up to ${LIFE_VALUE_BATCH_LIMIT} periods of your metrics, each named once`,
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(LIFE_VALUE_BATCH_LIMIT)
  @ValidateNested({ each: true })
  @Type(() => LifeValueCellDto)
  cells!: LifeValueCellDto[];
}

/** What a period holds: a number or an option's key, a text, or not applicable. */
export class LifeValueStateDto {
  @ApiProperty({ type: Number, format: 'double', nullable: true, example: 4 })
  value!: number | null;

  @ApiProperty({ type: String, nullable: true, example: null })
  text!: string | null;

  @ApiProperty({ example: false })
  notApplicable!: boolean;

  @ApiProperty({ type: String, required: false, example: 'breakup', description: 'Its marker; left out when it has none' })
  marker?: string;

  @ApiProperty({ type: Number, format: 'double', required: false, example: 0.5, description: 'Share of the period covered when partial (0 < coverage < 1); left out for a full period' })
  coverage?: number;
}

/** A period recorded: what it held before and holds now (null for no data), so the change can be taken back. */
export class LifeValueChangeDto {
  @ApiProperty({ example: 12 })
  metricId!: number;

  @ApiProperty({ example: '2026-03', description: 'The period’s name, as the values list names it' })
  period!: string;

  @ApiProperty({ type: LifeValueStateDto, nullable: true, description: 'What it held before; null for no data' })
  before!: LifeValueStateDto | null;

  @ApiProperty({ type: LifeValueStateDto, nullable: true, description: 'What it holds now; null for no data' })
  after!: LifeValueStateDto | null;
}

/** A period not recorded, as it was sent, and why. */
export class LifeValueRefusalDto {
  @ApiProperty({ example: 12 })
  metricId!: number;

  @ApiProperty({ example: '2026-03' })
  period!: string;

  @ApiProperty({ enum: LIFE_VALUE_REFUSALS, example: 'LIFE_VALUE_OUT_OF_RANGE' })
  code!: LifeValueRefusalCode;
}

export class LifeValuesResponseDto {
  @ApiProperty({ type: [LifeValueChangeDto], description: 'The periods recorded, in the order sent' })
  saved!: LifeValueChangeDto[];

  @ApiProperty({ type: [LifeValueRefusalDto], description: 'The periods not recorded, in the order sent' })
  refused!: LifeValueRefusalDto[];
}
