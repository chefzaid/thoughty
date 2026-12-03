import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, Max, Min, ValidateIf } from 'class-validator';
import { StrictBoolean, StrictNumber } from '@/common/validation';
import { LIFE_NUMBER_LIMIT } from './life-metrics.dto';

/** A period's value: a number (zero included), or not applicable. Leaving a period without data is `DELETE`. */
export class SetLifeValueDto {
  @ApiProperty({
    type: Number,
    format: 'double',
    nullable: true,
    required: false,
    example: 4,
    description: 'The number recorded, up to 6 decimals: a whole value of a rating’s scale, or a number within its range; required unless not applicable',
  })
  @ValidateIf((dto: SetLifeValueDto) => dto.notApplicable !== true || isGiven(dto.value))
  @StrictNumber()
  @Min(-LIFE_NUMBER_LIMIT)
  @Max(LIFE_NUMBER_LIMIT)
  value?: number | null;

  @ApiProperty({ required: false, example: false, description: 'True: the period does not apply (no value). Not the same as no data or zero' })
  @IsOptional()
  @StrictBoolean()
  notApplicable?: boolean;
}

function isGiven(value: unknown): boolean {
  return value !== null && value !== undefined;
}

export class LifeValueResponseDto {
  @ApiProperty({ example: 12 })
  metricId!: number;

  @ApiProperty({ example: '2026-03', description: '`YYYY-MM` for a monthly metric, `YYYY` for a yearly one' })
  period!: string;

  @ApiProperty({ type: Number, format: 'double', nullable: true, example: 4, description: 'Null when not applicable' })
  value!: number | null;

  @ApiProperty({ example: false })
  notApplicable!: boolean;
}

export class LifeValueListResponseDto {
  @ApiProperty({ type: [LifeValueResponseDto], description: 'Every value of the area’s metrics, archived ones included, by metric and period; a period without one has no data' })
  values!: LifeValueResponseDto[];
}
