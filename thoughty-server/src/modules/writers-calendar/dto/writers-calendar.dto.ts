import { ApiProperty } from '@nestjs/swagger';
import { IsIn, ValidateIf } from 'class-validator';
import { WritersTimeZone } from '@/common/validation';
import { WEEK_STARTS, type WeekStart } from '../writers-calendar';

const chosen = (_dto: object, value: unknown) => value !== null;

/** The writer's time zone and week start: what they chose, what their device reported, and what is used (ADR 0030). */
export class WritersCalendarDto {
  @ApiProperty({ type: String, nullable: true, example: null, description: 'The zone the writer chose in Profile; null to follow the device' })
  timeZone!: string | null;

  @ApiProperty({ enum: WEEK_STARTS, nullable: true, example: null, description: 'The day the writer chose for weeks to start on; null to follow the device' })
  weekStart!: WeekStart | null;

  @ApiProperty({ type: String, nullable: true, example: 'America/New_York', description: 'The zone the writer’s browser last reported; null until it has' })
  deviceTimeZone!: string | null;

  @ApiProperty({ enum: WEEK_STARTS, nullable: true, example: 'sunday', description: 'The week start the writer’s browser last reported; null until it has, or when it could not tell' })
  deviceWeekStart!: WeekStart | null;

  @ApiProperty({ example: 'America/New_York', description: 'The zone used: the writer’s choice, else the device’s, else Europe/Paris' })
  effectiveTimeZone!: string;

  @ApiProperty({ enum: WEEK_STARTS, example: 'sunday', description: 'The week start used: the writer’s choice, else the device’s, else Monday' })
  effectiveWeekStart!: WeekStart;
}

/** The writer's own choice, each null to follow the device. */
export class UpdateWritersCalendarDto {
  @ApiProperty({ type: String, nullable: true, maxLength: 64, example: 'Asia/Tokyo', description: 'An IANA time zone, or null to follow the device' })
  @ValidateIf(chosen)
  @WritersTimeZone()
  timeZone!: string | null;

  @ApiProperty({ enum: WEEK_STARTS, nullable: true, example: 'sunday', description: 'The day weeks start on, or null to follow the device' })
  @ValidateIf(chosen)
  @IsIn(WEEK_STARTS)
  weekStart!: WeekStart | null;
}

/** What the writer's browser reads: its time zone and, where it can tell, the locale's first day of the week. */
export class ReportDeviceCalendarDto {
  @ApiProperty({ type: String, maxLength: 64, example: 'America/New_York', description: 'The browser’s IANA time zone' })
  @WritersTimeZone()
  timeZone!: string;

  @ApiProperty({ enum: WEEK_STARTS, nullable: true, example: 'sunday', description: 'The locale’s first day of the week; null when the browser cannot tell or names another day' })
  @ValidateIf(chosen)
  @IsIn(WEEK_STARTS)
  weekStart!: WeekStart | null;
}
