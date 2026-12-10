import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional } from 'class-validator';
import { WritersDay } from '@/common/validation';
import { LIFE_ON_THIS_DAY_ITEMS } from '../life-on-this-day';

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

export class LifeOnThisDayResponseDto {
  @ApiProperty({
    type: () => [LifeOnThisDayItemDto],
    description: `Items done or under way, in logs and areas still tracked, whose days hold the month and day; the most recent first, ${LIFE_ON_THIS_DAY_ITEMS} at most`,
  })
  items!: LifeOnThisDayItemDto[];
}
