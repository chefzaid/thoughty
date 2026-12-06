import { ApiProperty, PartialType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, Max, MaxLength, Min, ValidateIf } from 'class-validator';
import { StrictInt, StrictNumber } from '@/common/validation';
import { LIFE_GOAL_COMPARISONS, LIFE_GOAL_MEASURES, LIFE_GOAL_SPANS, type LifeGoalComparison, type LifeGoalMeasure, type LifeGoalSpan } from '@/database/entities';
import { LifeDateProperty } from './life-dates';
import { LIFE_NUMBER_LIMIT } from './life-metrics.dto';
import { isSet, optionalText } from './life-text';

/** How many goals a writer keeps. */
export const LIFE_GOAL_LIMIT = 50;
export const LIFE_GOAL_NAME_MAX_LENGTH = 80;

const id = (description: string) => ApiProperty({ type: Number, nullable: true, required: false, example: 12, description });

/**
 * A goal on one of the writer's metrics or logs (ADR 0029 › Goals, targets and habits): exactly one of `metricId` and
 * `logId`, what it measures over its span, and the target to reach or stay within.
 */
export class CreateLifeGoalDto {
  @ApiProperty({ type: String, nullable: true, required: false, example: 'Read more', maxLength: LIFE_GOAL_NAME_MAX_LENGTH, description: 'Your own words for it; null to describe it from what it measures' })
  @IsOptional()
  @Transform(optionalText)
  @ValidateIf(isSet)
  @IsString()
  @MaxLength(LIFE_GOAL_NAME_MAX_LENGTH)
  name?: string | null;

  @id('A metric of yours holding numbers (not a choice or a text), in any area; null for a log’s goal')
  @IsOptional()
  @ValidateIf(isSet)
  @StrictInt()
  metricId?: number | null;

  @id('A log of yours, whose items done it counts or whose field it averages or adds up; null for a metric’s goal')
  @IsOptional()
  @ValidateIf(isSet)
  @StrictInt()
  logId?: number | null;

  @id('A number, amount or rating field of the log to average or add up; null to count the items done')
  @IsOptional()
  @ValidateIf(isSet)
  @StrictInt()
  logFieldId?: number | null;

  @ApiProperty({
    enum: LIFE_GOAL_MEASURES,
    example: 'average',
    description: 'A metric’s `average` or `total` of its values, or the `count` of its periods meeting its target (or yes); '
      + 'a log’s `count` of items done, or the `average` or `total` of its field over them',
  })
  @IsIn(LIFE_GOAL_MEASURES)
  measure!: LifeGoalMeasure;

  @ApiProperty({ enum: LIFE_GOAL_COMPARISONS, example: 'at_least', description: 'Reach the target (`at_least`) or stay within it (`at_most`)' })
  @IsIn(LIFE_GOAL_COMPARISONS)
  comparison!: LifeGoalComparison;

  @ApiProperty({ type: Number, format: 'double', example: 4, description: 'The number to reach or stay within, up to 6 decimals' })
  @StrictNumber()
  @Min(-LIFE_NUMBER_LIMIT)
  @Max(LIFE_NUMBER_LIMIT)
  target!: number;

  @ApiProperty({
    enum: LIFE_GOAL_SPANS,
    example: 'year',
    description: 'Your current week, month, quarter or year, each in turn (in your calendar), or `dates` between `startsOn` and `endsOn`; '
      + 'a metric’s periods must fit in it',
  })
  @IsIn(LIFE_GOAL_SPANS)
  span!: LifeGoalSpan;

  @LifeDateProperty('The first day of a goal between two days; none for the other spans')
  startsOn?: string | null;

  @LifeDateProperty('The last day of a goal between two days; none for the other spans')
  endsOn?: string | null;
}

/** The fields to change; the goal is checked again as a whole. */
export class UpdateLifeGoalDto extends PartialType(CreateLifeGoalDto) {}

export class LifeGoalResponseDto {
  @ApiProperty({ example: 3 })
  id!: number;

  @ApiProperty({ type: String, nullable: true, example: null })
  name!: string | null;

  @ApiProperty({ type: Number, nullable: true, example: 12 })
  metricId!: number | null;

  @ApiProperty({ type: Number, nullable: true, example: null })
  logId!: number | null;

  @ApiProperty({ type: Number, nullable: true, example: null })
  logFieldId!: number | null;

  @ApiProperty({ enum: LIFE_GOAL_MEASURES, example: 'average' })
  measure!: LifeGoalMeasure;

  @ApiProperty({ enum: LIFE_GOAL_COMPARISONS, example: 'at_least' })
  comparison!: LifeGoalComparison;

  @ApiProperty({ type: Number, format: 'double', example: 4 })
  target!: number;

  @ApiProperty({ enum: LIFE_GOAL_SPANS, example: 'year' })
  span!: LifeGoalSpan;

  @ApiProperty({ type: String, format: 'date', nullable: true, example: null })
  startsOn!: string | null;

  @ApiProperty({ type: String, format: 'date', nullable: true, example: null })
  endsOn!: string | null;
}

export class LifeGoalListResponseDto {
  @ApiProperty({ type: [LifeGoalResponseDto], description: 'In the order they were set' })
  goals!: LifeGoalResponseDto[];

  @ApiProperty({ example: LIFE_GOAL_LIMIT })
  limit!: number;
}
