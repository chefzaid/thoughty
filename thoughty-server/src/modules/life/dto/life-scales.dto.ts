import { ApiProperty, PartialType } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsString, Max, MaxLength, Min, MinLength, ValidateNested } from 'class-validator';
import { StrictInt } from '@/common/validation';
import { LifeMetricLabelDto, MAX_RATING_SCALE_SPAN } from './life-metrics.dto';
import { trim } from './life-text';

/** How many scale presets one writer can keep. */
export const LIFE_SCALE_LIMIT = 50;
export const LIFE_SCALE_NAME_MAX_LENGTH = 50;
/** The lowest and highest values a preset's scale may take. */
export const LIFE_SCALE_BOUND = 1000;

export class CreateLifeScaleDto {
  @ApiProperty({ example: 'Quality', minLength: 1, maxLength: LIFE_SCALE_NAME_MAX_LENGTH })
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(LIFE_SCALE_NAME_MAX_LENGTH)
  name!: string;

  @ApiProperty({ example: 1, description: 'The scale’s lowest value, whole' })
  @StrictInt()
  @Min(-LIFE_SCALE_BOUND)
  @Max(LIFE_SCALE_BOUND)
  minValue!: number;

  @ApiProperty({ example: 5, description: `The scale’s highest value, whole, ${MAX_RATING_SCALE_SPAN} above the lowest at most` })
  @StrictInt()
  @Min(-LIFE_SCALE_BOUND)
  @Max(LIFE_SCALE_BOUND)
  maxValue!: number;

  @ApiProperty({ type: [LifeMetricLabelDto], description: 'Words for some values of the scale, one each' })
  @IsArray()
  @ArrayMaxSize(MAX_RATING_SCALE_SPAN + 1)
  @ValidateNested({ each: true })
  @Type(() => LifeMetricLabelDto)
  labels!: LifeMetricLabelDto[];
}

/** The fields to change; a new range must hold every value of the ratings that use the preset. */
export class UpdateLifeScaleDto extends PartialType(CreateLifeScaleDto) {}

export class LifeScaleResponseDto {
  @ApiProperty({ example: 2 })
  id!: number;

  @ApiProperty({ example: 'Quality' })
  name!: string;

  @ApiProperty({ example: 1 })
  minValue!: number;

  @ApiProperty({ example: 5 })
  maxValue!: number;

  @ApiProperty({ type: [LifeMetricLabelDto], description: 'Its words, by value' })
  labels!: LifeMetricLabelDto[];

  @ApiProperty({ example: 6, description: 'How many metrics use it, archived ones included' })
  metricCount!: number;
}

export class LifeScaleListResponseDto {
  @ApiProperty({ type: [LifeScaleResponseDto], description: 'By name' })
  scales!: LifeScaleResponseDto[];

  @ApiProperty({ example: LIFE_SCALE_LIMIT, description: 'How many scale presets a writer can keep' })
  limit!: number;
}
