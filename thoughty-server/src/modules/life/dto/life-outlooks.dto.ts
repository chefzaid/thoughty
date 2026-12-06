import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsOptional, IsString, Max, MaxLength, Min, ValidateIf } from 'class-validator';
import { StrictInt } from '@/common/validation';
import { isSet, optionalText } from './life-text';

/** How many year outlooks a writer keeps: one per area and year, and one for their life as a whole. */
export const LIFE_OUTLOOK_LIMIT = 2000;
/** The highest hope, on the area scores' scale. */
export const LIFE_OUTLOOK_HOPE_MAX = 10;
export const LIFE_OUTLOOK_INTENTION_MAX_LENGTH = 2000;
/** The years an outlook can be for, as the metrics' periods. */
export const LIFE_OUTLOOK_FIRST_YEAR = 1900;
export const LIFE_OUTLOOK_LAST_YEAR = 2100;

/**
 * What the writer hopes for a year and means to do with it (ADR 0029 › The year's outlook and intentions), for one of
 * their areas or their life as a whole; neither a hope nor an intention takes the outlook away.
 */
export class SetLifeOutlookDto {
  @ApiProperty({ type: Number, nullable: true, required: false, example: 4, description: 'One of the writer’s areas; null or left out for their life as a whole' })
  @IsOptional()
  @ValidateIf(isSet)
  @StrictInt()
  @Min(1)
  areaId?: number | null;

  @ApiProperty({
    type: Number,
    nullable: true,
    required: false,
    minimum: 0,
    maximum: LIFE_OUTLOOK_HOPE_MAX,
    example: 7,
    description: 'The score hoped for the year, from 0 to 10 like the area scores; null for none',
  })
  @IsOptional()
  @ValidateIf(isSet)
  @StrictInt()
  @Min(0)
  @Max(LIFE_OUTLOOK_HOPE_MAX)
  hope?: number | null;

  @ApiProperty({
    type: String,
    nullable: true,
    required: false,
    maxLength: LIFE_OUTLOOK_INTENTION_MAX_LENGTH,
    example: 'See my friends every month, and say yes to the trip.',
    description: 'What the writer means to do with the year, trimmed; empty or null for none',
  })
  @IsOptional()
  @Transform(optionalText)
  @ValidateIf(isSet)
  @IsString()
  @MaxLength(LIFE_OUTLOOK_INTENTION_MAX_LENGTH)
  intention?: string | null;
}

export class LifeOutlookResponseDto {
  @ApiProperty({ example: 3 })
  id!: number;

  @ApiProperty({ example: 2026 })
  year!: number;

  @ApiProperty({ type: Number, nullable: true, example: 4, description: 'The area; null for the writer’s life as a whole' })
  areaId!: number | null;

  @ApiProperty({ type: Number, nullable: true, minimum: 0, maximum: LIFE_OUTLOOK_HOPE_MAX, example: 7 })
  hope!: number | null;

  @ApiProperty({ type: String, nullable: true, example: 'See my friends every month, and say yes to the trip.' })
  intention!: string | null;

  @ApiProperty({ example: '2026-01-02T09:00:00.000Z', description: 'When it was last written' })
  updatedAt!: Date;
}

export class LifeOutlookListResponseDto {
  @ApiProperty({ type: [LifeOutlookResponseDto], description: 'Every year’s, the earliest year first, the life as a whole before the areas' })
  outlooks!: LifeOutlookResponseDto[];

  @ApiProperty({ example: LIFE_OUTLOOK_LIMIT, description: 'How many outlooks a writer keeps' })
  limit!: number;
}

export class LifeOutlookSetResponseDto {
  @ApiProperty({ type: LifeOutlookResponseDto, nullable: true, description: 'The outlook as kept; null once neither a hope nor an intention is left' })
  outlook!: LifeOutlookResponseDto | null;
}
