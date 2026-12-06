import { ApiProperty } from '@nestjs/swagger';
import { IsString, Max, MaxLength, Min } from 'class-validator';
import { StrictBoolean, StrictInt } from '@/common/validation';

/** The writer's check-in reminder: by email, on their devices, or both, at a local hour. */
export class LifeCheckInReminderDto {
  @ApiProperty({ example: true, description: 'The reminder comes by email; off until the writer turns it on' })
  enabled!: boolean;

  @ApiProperty({ example: false, description: 'The reminder comes as a notification to the writer’s devices with reminders on' })
  push!: boolean;

  @ApiProperty({ example: 19, minimum: 0, maximum: 23, description: 'Local hour it arrives at' })
  deliveryHour!: number;

  @ApiProperty({ example: 'Europe/Paris', type: String, nullable: true, description: 'IANA time zone of the hour; null until first saved' })
  timeZone!: string | null;

  @ApiProperty({
    example: '2026-12-05T18:00:00.000Z',
    type: String,
    nullable: true,
    description: 'When it is next looked at, sent only if something is due then; null while it is off',
  })
  nextSendAt!: string | null;

  @ApiProperty({ example: true, description: 'Whether the account has a verified email and this server can send email' })
  emailAvailable!: boolean;

  @ApiProperty({ example: true, description: 'Whether this server can send notifications and the writer has a device with reminders on' })
  pushAvailable!: boolean;
}

/** Turning the check-in reminder on or off, by email and on devices, and choosing its hour and time zone. */
export class UpdateLifeCheckInReminderDto {
  @ApiProperty({ example: true })
  @StrictBoolean()
  enabled!: boolean;

  @ApiProperty({ example: false })
  @StrictBoolean()
  push!: boolean;

  @ApiProperty({ example: 19, minimum: 0, maximum: 23 })
  @StrictInt()
  @Min(0)
  @Max(23)
  deliveryHour!: number;

  @ApiProperty({ example: 'Europe/Paris', maxLength: 64 })
  @IsString()
  @MaxLength(64)
  timeZone!: string;
}
