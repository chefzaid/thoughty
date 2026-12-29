import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional } from 'class-validator';
import { WritersDay } from '@/common/validation';
import { LIFE_ON_THIS_DAY_ITEMS, LIFE_ON_THIS_DAY_TYPES, LIFE_ON_THIS_DAY_VALUES, LIFE_ON_THIS_DAY_YEARS, LIFE_UPCOMING_DAYS, LIFE_UPCOMING_ITEMS } from '../life-on-this-day';
import { LifeMetricLabelDto } from './life-metrics.dto';

/** `GET /api/life/on-this-day`: the writer's day. */
export class LifeOnThisDayQueryDto {
  @ApiPropertyOptional({
    example: '2026-12-10',
    format: 'date',
    description: 'The writer’s own day (the UTC day or the one before or after it), whose month and day are looked for in earlier years; the server’s UTC day when left out',
  })
  @IsOptional()
  @WritersDay()
  today?: string;
}

/** A log item that was happening on the writer's month and day in an earlier year. */
export class LifeOnThisDayItemDto {
  @ApiProperty({ example: 1, minimum: 1, description: 'How many years before the writer’s year it was' })
  yearsAgo!: number;

  @ApiProperty({ example: '2025-12-10', description: 'The item’s own day that year: the month and day, or 29 February when shown on the 28th of a year without one' })
  day!: string;

  @ApiProperty({ example: 120 })
  itemId!: number;

  @ApiProperty({ example: 'Lisbon' })
  title!: string;

  @ApiProperty({ example: 4 })
  logId!: number;

  @ApiProperty({ example: 'Trips' })
  logName!: string;

  @ApiProperty({ type: String, nullable: true, example: '🧳' })
  logIcon!: string | null;

  @ApiProperty({ example: 1 })
  areaId!: number;

  @ApiProperty({ example: '2025-12-08', description: 'The day it happened' })
  occurredOn!: string;

  @ApiProperty({ type: String, nullable: true, example: '2025-12-14', description: 'Its last day, for one that lasted' })
  endedOn!: string | null;
}

/** A daily metric's value on the writer's month and day in an earlier year. */
export class LifeOnThisDayValueDto {
  @ApiProperty({ example: 1, minimum: 1, description: 'How many years before the writer’s year it was' })
  yearsAgo!: number;

  @ApiProperty({ example: '2025-12-10', description: 'The day of the value' })
  day!: string;

  @ApiProperty({ example: 12 })
  metricId!: number;

  @ApiProperty({ example: 'Mood' })
  metricName!: string;

  @ApiProperty({ example: 1 })
  areaId!: number;

  @ApiProperty({ example: 'Life' })
  areaName!: string;

  @ApiProperty({ type: String, nullable: true, example: '🙂' })
  areaIcon!: string | null;

  @ApiProperty({ enum: LIFE_ON_THIS_DAY_TYPES, example: 'rating' })
  type!: (typeof LIFE_ON_THIS_DAY_TYPES)[number];

  @ApiProperty({ type: String, nullable: true, example: null, description: 'A number’s unit, or a duration’s (`minutes` or `hours`)' })
  unit!: string | null;

  @ApiProperty({ type: Number, nullable: true, example: 1 })
  minValue!: number | null;

  @ApiProperty({ type: Number, nullable: true, example: 5 })
  maxValue!: number | null;

  @ApiProperty({ type: [LifeMetricLabelDto], description: 'A rating’s or a choice’s words for its values' })
  labels!: LifeMetricLabelDto[];

  @ApiProperty({ type: Number, format: 'double', example: 4, description: 'The number, the duration, 1 for yes and 0 for no, or the choice’s key' })
  value!: number;
}

/** A planned log item (such as an appointment or check-up) coming up within the next 30 days. */
export class LifeUpcomingItemDto {
  @ApiProperty({ example: 142 })
  itemId!: number;

  @ApiProperty({ example: 'Annual dental check-up' })
  title!: string;

  @ApiProperty({ example: 8 })
  logId!: number;

  @ApiProperty({ example: 'Appointments' })
  logName!: string;

  @ApiProperty({ type: String, nullable: true, example: '🩺' })
  logIcon!: string | null;

  @ApiProperty({ example: 2 })
  areaId!: number;

  @ApiProperty({ example: 'Health' })
  areaName!: string;

  @ApiProperty({ example: '2026-12-15', description: 'The scheduled day' })
  occurredOn!: string;

  @ApiProperty({ type: String, nullable: true, example: null, description: 'Its last day, for one that lasts' })
  endedOn!: string | null;

  @ApiProperty({ example: 5, minimum: 0, description: 'Whole calendar days from the writer’s day (0 for today)' })
  daysUntil!: number;
}

export class LifeOnThisDayResponseDto {
  @ApiProperty({
    type: () => [LifeOnThisDayItemDto],
    description: `Items done or under way, in logs and areas still tracked, whose days hold the month and day; the most recent first, ${LIFE_ON_THIS_DAY_ITEMS} at most`,
  })
  items!: LifeOnThisDayItemDto[];

  @ApiProperty({
    type: () => [LifeOnThisDayValueDto],
    description: `Values of daily ratings, numbers, durations, yes or no and choices, in metrics and areas still tracked, on the month and day up to ${LIFE_ON_THIS_DAY_YEARS} years back; the most recent first, ${LIFE_ON_THIS_DAY_VALUES} at most`,
  })
  values!: LifeOnThisDayValueDto[];

  @ApiProperty({
    type: () => [LifeUpcomingItemDto],
    description: `Planned log items (appointments, check-ups and plans) scheduled within the next ${LIFE_UPCOMING_DAYS} days, soonest first, ${LIFE_UPCOMING_ITEMS} at most`,
  })
  upcoming!: LifeUpcomingItemDto[];
}
