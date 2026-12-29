import { ApiProperty, PartialType } from '@nestjs/swagger';
import { Transform, type TransformFnParams } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsOptional, IsString, Matches, MaxLength, Min, MinLength, ValidateIf } from 'class-validator';
import { StrictBoolean, StrictInt } from '@/common/validation';
import { ScoreWeightProperty, ScoreWeightResponse } from './life-dashboards.dto';
import { EndsOnResponse, EraIdResponse, LifeDateProperty, LifeEraProperty, StartsOnResponse } from './life-dates';
import { COLOR_PATTERN, isSet, optionalText, trim, upperColor } from './life-text';

/** How many areas one writer can keep, archived ones included. */
export const LIFE_AREA_LIMIT = 50;
/** How many sub-areas one area can hold. */
export const LIFE_SUB_AREA_LIMIT = 20;
export const LIFE_AREA_NAME_MAX_LENGTH = 50;
export const LIFE_AREA_DESCRIPTION_MAX_LENGTH = 500;
export const LIFE_AREA_ICON_MAX_LENGTH = 16;
/** How many tags an area shows the entries of. */
export const LIFE_AREA_TAG_LIMIT = 10;
/** As long as an entry's tag can be. */
export const LIFE_AREA_TAG_MAX_LENGTH = 50;

/** The tags as given, each trimmed, empty ones and repeats left out; anything else stays as sent for the validator. */
export const areaTags = ({ value }: TransformFnParams): unknown => {
  if (!Array.isArray(value)) return value;
  const trimmed = value.map((tag: unknown) => (typeof tag === 'string' ? tag.trim() : tag));
  return [...new Set(trimmed.filter((tag) => tag !== ''))];
};

export class CreateLifeAreaDto {
  @ApiProperty({ example: 'Health', minLength: 1, maxLength: LIFE_AREA_NAME_MAX_LENGTH })
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(LIFE_AREA_NAME_MAX_LENGTH)
  name!: string;

  @ApiProperty({ type: String, nullable: true, required: false, example: '🏃', maxLength: LIFE_AREA_ICON_MAX_LENGTH, description: 'An emoji; null for the default one' })
  @IsOptional()
  @Transform(optionalText)
  @ValidateIf(isSet)
  @IsString()
  @MaxLength(LIFE_AREA_ICON_MAX_LENGTH)
  icon?: string | null;

  @ApiProperty({ type: String, nullable: true, required: false, example: '#2A9D8F', description: 'Accent colour (#RRGGBB)' })
  @IsOptional()
  @Transform(upperColor)
  @ValidateIf(isSet)
  @IsString()
  @Matches(COLOR_PATTERN, { message: 'color must be a hex colour such as #2A9D8F' })
  color?: string | null;

  @ApiProperty({ type: String, nullable: true, required: false, example: 'Body and mind', maxLength: LIFE_AREA_DESCRIPTION_MAX_LENGTH })
  @IsOptional()
  @Transform(optionalText)
  @ValidateIf(isSet)
  @IsString()
  @MaxLength(LIFE_AREA_DESCRIPTION_MAX_LENGTH)
  description?: string | null;

  @LifeDateProperty('The first day the area is tracked; null for no start. Its metrics’ periods before it are not missing')
  startsOn?: string | null;

  @LifeDateProperty('The last day the area is tracked; null while it goes on')
  endsOn?: string | null;

  @LifeEraProperty()
  eraId?: number | null;

  @ApiProperty({ type: Number, nullable: true, required: false, example: 4, description: 'One of your diaries, whose entries the area shows next to its metrics; null for none' })
  @IsOptional()
  @ValidateIf(isSet)
  @StrictInt()
  @Min(1)
  diaryId?: number | null;

  @ApiProperty({
    type: [String],
    required: false,
    example: ['sport', 'sleep'],
    maxItems: LIFE_AREA_TAG_LIMIT,
    description: 'Tags whose entries the area shows next to its metrics, as the journal writes them (trimmed, each once)',
  })
  @IsOptional()
  @Transform(areaTags)
  @IsArray()
  @ArrayMaxSize(LIFE_AREA_TAG_LIMIT)
  @IsString({ each: true })
  @MaxLength(LIFE_AREA_TAG_MAX_LENGTH, { each: true })
  tags?: string[];

  @ScoreWeightProperty('How much the area counts in the life score, from 0 (left out) to 10; 1 unless you say otherwise')
  scoreWeight?: number;

  @ApiProperty({ required: false, example: false, description: 'True marks the area as sensitive: left off dashboards and the year in review' })
  @IsOptional()
  @StrictBoolean()
  sensitive?: boolean;
}

/** The fields to change, and whether the area is archived; the others stay as they are. */
export class UpdateLifeAreaDto extends PartialType(CreateLifeAreaDto) {
  @ApiProperty({ required: false, description: 'True archives the area (its metrics and values are kept), false brings it back' })
  @IsOptional()
  @StrictBoolean()
  archived?: boolean;
}

export class ReorderLifeItemsDto {
  @ApiProperty({ type: [Number], example: [3, 1, 2], description: 'Every id of the list, in their new order' })
  @IsArray()
  @ArrayMaxSize(1000)
  @StrictInt({ each: true })
  ids!: number[];
}

export class CreateLifeSubAreaDto {
  @ApiProperty({ example: 'Friends', minLength: 1, maxLength: LIFE_AREA_NAME_MAX_LENGTH })
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(LIFE_AREA_NAME_MAX_LENGTH)
  name!: string;
}

export class UpdateLifeSubAreaDto extends CreateLifeSubAreaDto {}

export class LifeAreaResponseDto {
  @ApiProperty({ example: 3 })
  id!: number;

  @ApiProperty({ example: 'Health' })
  name!: string;

  @ApiProperty({ type: String, nullable: true, example: '🏃' })
  icon!: string | null;

  @ApiProperty({ type: String, nullable: true, example: '#2A9D8F' })
  color!: string | null;

  @ApiProperty({ type: String, nullable: true, example: 'Body and mind' })
  description!: string | null;

  @ApiProperty({ example: 0, description: 'Its place among the writer’s areas, from 0' })
  position!: number;

  @StartsOnResponse()
  startsOn!: string | null;

  @EndsOnResponse()
  endsOn!: string | null;

  @EraIdResponse()
  eraId!: number | null;

  @ApiProperty({ type: Number, nullable: true, example: 4, description: 'The diary whose entries the area shows; null for none' })
  diaryId!: number | null;

  @ApiProperty({ type: [String], example: ['sport'], description: 'The tags whose entries the area shows' })
  tags!: string[];

  @ScoreWeightResponse('How much the area counts in the life score, from 0 (left out) to 10')
  scoreWeight!: number;

  @ApiProperty({ example: false, description: 'True when the area is marked sensitive and left off dashboards and the year in review' })
  sensitive!: boolean;

  @ApiProperty({ example: false })
  archived!: boolean;

  @ApiProperty({ example: 4, description: 'Its metrics still tracked (not archived)' })
  metricCount!: number;

  @ApiProperty({ example: '2026-12-03T09:30:00.000Z' })
  createdAt!: Date;

  @ApiProperty({ example: '2026-12-03T09:30:00.000Z' })
  updatedAt!: Date;
}

export class LifeAreaListResponseDto {
  @ApiProperty({ type: [LifeAreaResponseDto], description: 'In the writer’s order, archived areas included' })
  areas!: LifeAreaResponseDto[];

  @ApiProperty({ example: LIFE_AREA_LIMIT, description: 'How many areas a writer can keep' })
  limit!: number;
}

export class LifeSubAreaResponseDto {
  @ApiProperty({ example: 7 })
  id!: number;

  @ApiProperty({ example: 3 })
  areaId!: number;

  @ApiProperty({ example: 'Friends' })
  name!: string;

  @ApiProperty({ example: 0 })
  position!: number;
}
