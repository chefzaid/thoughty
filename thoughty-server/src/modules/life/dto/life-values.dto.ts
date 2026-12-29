import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsOptional, IsString, Max, MaxLength, Min, MinLength, ValidateIf } from 'class-validator';
import { StrictBoolean, StrictNumber } from '@/common/validation';
import { LIFE_MARKER_MAX_LENGTH, LIFE_NUMBER_LIMIT, LIFE_TEXT_VALUE_MAX_LENGTH } from './life-metrics.dto';
import { trim } from './life-text';

/**
 * A period's value: a number (zero included) or a choice's option in `value`, a text metric's words in `text`, or not
 * applicable. Leaving a period without data is `DELETE`.
 */
export class SetLifeValueDto {
  @ApiProperty({
    type: Number,
    format: 'double',
    nullable: true,
    required: false,
    example: 4,
    description: 'Up to 6 decimals: a whole value of a rating’s scale, a number or a duration (in the metric’s unit) within its range, '
      + '1 for yes and 0 for no, how often from 0 (Never) to 4 (Many), a trend from -2 (`--`) to 2 (`++`), or a choice’s option key; '
      + 'required unless not applicable or a text',
  })
  @ValidateIf((dto: SetLifeValueDto) => (dto.notApplicable !== true && !isGiven(dto.text)) || isGiven(dto.value))
  @StrictNumber()
  @Min(-LIFE_NUMBER_LIMIT)
  @Max(LIFE_NUMBER_LIMIT)
  value?: number | null;

  @ApiProperty({ type: String, nullable: true, required: false, example: 'Moved to Lisbon', maxLength: LIFE_TEXT_VALUE_MAX_LENGTH, description: 'A text metric’s words, trimmed' })
  @IsOptional()
  @Transform(trim)
  @ValidateIf((dto: SetLifeValueDto) => isGiven(dto.text))
  @IsString()
  @MinLength(1)
  @MaxLength(LIFE_TEXT_VALUE_MAX_LENGTH)
  text?: string | null;

  @ApiProperty({ required: false, example: false, description: 'True: the period does not apply (no value). Not the same as no data or zero' })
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

function isGiven(value: unknown): boolean {
  return value !== null && value !== undefined;
}

export class LifeValueResponseDto {
  @ApiProperty({ example: 12 })
  metricId!: number;

  @ApiProperty({
    example: '2026-03',
    description: '`YYYY-MM-DD` for a daily metric, the Monday a week starts on (`YYYY-MM-DD`) for a weekly one, `YYYY-MM` for a monthly one, '
      + '`YYYY-Qn` for a quarterly one, `YYYY` for a yearly one',
  })
  period!: string;

  @ApiProperty({ type: Number, format: 'double', nullable: true, example: 4, description: 'The number or the choice’s option key; null for a text or when not applicable' })
  value!: number | null;

  @ApiProperty({ type: String, nullable: true, example: null, description: 'A text metric’s words; null otherwise' })
  text!: string | null;

  @ApiProperty({ example: false })
  notApplicable!: boolean;

  @ApiProperty({ type: String, required: false, example: 'breakup', description: 'The period’s marker, typed after `|` in its cell (empty for one without words); left out when it has none' })
  marker?: string;

  @ApiProperty({ type: Number, format: 'double', required: false, example: 0.5, description: 'Share of the period covered when partial (0 < coverage < 1); left out for a full period' })
  coverage?: number;

  @ApiProperty({ example: false, description: 'A counter’s count of the period’s entries, worked out from them, not typed (read-only)' })
  counted!: boolean;
}

export class LifeValueListResponseDto {
  @ApiProperty({ type: [LifeValueResponseDto], description: 'Every value of the area’s metrics, archived ones included, by metric and period; a period without one has no data' })
  values!: LifeValueResponseDto[];
}
