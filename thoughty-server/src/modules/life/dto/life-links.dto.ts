import { ApiProperty } from '@nestjs/swagger';
import { IsDateString, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { StrictInt } from '@/common/validation';
import { LIFE_METRIC_FREQUENCIES, type LifeMetricFrequency } from '@/database/entities';
import { LifeAreaResponseDto } from './life-areas.dto';
import { LifeMetricResponseDto } from './life-metrics.dto';
import { LifeValueResponseDto } from './life-values.dto';

/** How many entries can be written about one value, and how many values one entry can be about. */
export const LIFE_ENTRY_LINK_LIMIT = 20;
/** The most entries an area shows at once. */
export const LIFE_AREA_ENTRIES_MAX = 50;

const PERIOD_DESCRIPTION = 'The period, named as its metric’s values are: `YYYY-MM-DD` for a day or a week (its Monday), `YYYY-MM`, `YYYY-Qn` or `YYYY`';

/** A journal entry to link to one period of a metric, as a note on its value. */
export class CreateLifeEntryLinkDto {
  @ApiProperty({ example: '2026-03', description: PERIOD_DESCRIPTION })
  @IsString()
  @MaxLength(10)
  period!: string;

  @ApiProperty({ example: 120, description: 'One of your entries, out of the recycle bin' })
  @StrictInt()
  @Min(1)
  entryId!: number;
}

/** An entry written about a period of a metric, with what the journal and the area need to show it. */
export class LifeEntryLinkResponseDto {
  @ApiProperty({ example: 31 })
  id!: number;

  @ApiProperty({ example: 120 })
  entryId!: number;

  @ApiProperty({ example: '2026-03-04', description: 'The entry’s day' })
  entryDate!: string;

  @ApiProperty({ type: String, nullable: true, example: 'A long walk', description: 'The entry’s title; null for none, or while it is a sealed time capsule' })
  entryTitle!: string | null;

  @ApiProperty({ example: 12 })
  metricId!: number;

  @ApiProperty({ example: 'Happiness' })
  metricName!: string;

  @ApiProperty({ enum: LIFE_METRIC_FREQUENCIES, example: 'month' })
  frequency!: LifeMetricFrequency;

  @ApiProperty({ example: '2026-03', description: PERIOD_DESCRIPTION })
  period!: string;

  @ApiProperty({ example: 3 })
  areaId!: number;

  @ApiProperty({ example: 'Health' })
  areaName!: string;

  @ApiProperty({ type: String, nullable: true, example: '🏃' })
  areaIcon!: string | null;
}

export class LifeEntryLinkListResponseDto {
  @ApiProperty({
    type: [LifeEntryLinkResponseDto],
    description: 'Every entry written about a value, the latest period first; entries in the recycle bin are left out',
  })
  links!: LifeEntryLinkResponseDto[];
}

export class LifeAreaEntriesQueryDto {
  @ApiProperty({ required: false, default: 10, minimum: 1, maximum: LIFE_AREA_ENTRIES_MAX, description: 'How many entries, the latest first' })
  @IsOptional()
  @StrictInt()
  @Min(1)
  @Max(LIFE_AREA_ENTRIES_MAX)
  limit?: number;
}

/** An entry of an area's diary or tags, as the area shows it. */
export class LifeAreaEntryDto {
  @ApiProperty({ example: 120 })
  id!: number;

  @ApiProperty({ example: '2026-03-04' })
  date!: string;

  @ApiProperty({ type: String, nullable: true, example: 'A long walk' })
  title!: string | null;

  @ApiProperty({ example: 'Walked to the lighthouse and back…', description: 'The start of its text, as plain text' })
  excerpt!: string;

  @ApiProperty({ type: [String], example: ['sport'] })
  tags!: string[];

  @ApiProperty({ type: Number, nullable: true, example: 4, description: 'The diary it is written in' })
  diaryId!: number | null;
}

export class LifeAreaEntriesResponseDto {
  @ApiProperty({
    type: [LifeAreaEntryDto],
    description: 'Your entries in the area’s diary or carrying one of its tags, the latest first: none in the recycle bin, '
      + 'no sealed time capsule, and no locked entry unless unlocked',
  })
  entries!: LifeAreaEntryDto[];

  @ApiProperty({ example: false, description: 'More entries match than were sent' })
  hasMore!: boolean;
}

export class LifeCheckInQueryDto {
  @ApiProperty({ example: '2026-12-05', description: 'The writer’s day (`YYYY-MM-DD`), whose periods and the ones before them the check-in fills' })
  @IsDateString({ strict: true })
  today!: string;
}

/** Everything the check-in screen needs to work out what is due across the areas. */
export class LifeCheckInResponseDto {
  @ApiProperty({ type: [LifeAreaResponseDto], description: 'The areas still tracked (not archived), in the writer’s order' })
  areas!: LifeAreaResponseDto[];

  @ApiProperty({ type: [LifeMetricResponseDto], description: 'Their metrics still tracked that the check-in asks for, in their order' })
  metrics!: LifeMetricResponseDto[];

  @ApiProperty({ type: [LifeValueResponseDto], description: 'Those metrics’ values in periods starting from 1 January of the year before `today`' })
  values!: LifeValueResponseDto[];

  @ApiProperty({ type: [LifeEntryLinkResponseDto], description: 'The entries written about those values' })
  links!: LifeEntryLinkResponseDto[];
}
