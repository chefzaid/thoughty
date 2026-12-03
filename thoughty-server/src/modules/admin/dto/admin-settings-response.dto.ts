import { ApiProperty } from '@nestjs/swagger';
import { ANNOUNCEMENT_SEVERITIES, APP_LIMIT_KEYS, APP_LIMIT_UNITS, type AnnouncementSeverity, type AppLimitKey, type AppLimitUnit } from '@/common/app-settings';

const UPDATED_BY = { type: String, nullable: true, example: 'owner', description: 'The admin who changed it last; null once their account is gone' } as const;

/** The published announcement, as the admin sees it. */
export class AdminAnnouncementDto {
  @ApiProperty({ example: '6c8f1f9e-0d5b-4a5e-9d7a-1c2b3d4e5f60', description: 'New with each publication; what a writer’s dismissal names' })
  id!: string;

  @ApiProperty({ example: 'Thoughty will be read-only on Sunday from 9:00 to 9:30 UTC.' })
  en!: string;

  @ApiProperty({ example: 'Thoughty sera en lecture seule dimanche de 9 h à 9 h 30 UTC.' })
  fr!: string;

  @ApiProperty({ example: 'Thoughty estará en modo de solo lectura el domingo de 9:00 a 9:30 UTC.' })
  es!: string;

  @ApiProperty({ enum: ANNOUNCEMENT_SEVERITIES, example: 'info' })
  severity!: AnnouncementSeverity;

  @ApiProperty({ type: String, nullable: true, example: null })
  endsAt!: string | null;

  @ApiProperty({ example: '2026-12-01T09:00:00.000Z' })
  publishedAt!: string;

  @ApiProperty({ example: true, description: 'false once its end has passed: writers no longer see it' })
  showing!: boolean;

  @ApiProperty(UPDATED_BY)
  updatedBy!: string | null;
}

export class AdminMaintenanceDto {
  @ApiProperty({ example: false, description: 'Whether the API refuses writes now' })
  readOnly!: boolean;

  @ApiProperty({ type: String, nullable: true, example: null })
  message!: string | null;

  @ApiProperty({ type: String, nullable: true, example: null, description: 'When it was turned on; null while off' })
  since!: string | null;

  @ApiProperty({ ...UPDATED_BY, description: 'The admin who turned it on; null while off or once their account is gone' })
  updatedBy!: string | null;
}

/** One limit: the value in effect, its default and its bounds. */
export class AdminLimitDto {
  @ApiProperty({ enum: APP_LIMIT_KEYS, example: 'pushDevices' })
  key!: AppLimitKey;

  @ApiProperty({ enum: APP_LIMIT_UNITS, example: 'count', description: 'megabytes of one file, a number of writers or devices, or actions per hour per account' })
  unit!: AppLimitUnit;

  @ApiProperty({ example: 10, description: 'In effect now' })
  value!: number;

  @ApiProperty({ example: 10 })
  default!: number;

  @ApiProperty({ example: 1 })
  min!: number;

  @ApiProperty({ example: 20 })
  max!: number;

  @ApiProperty({ example: false, description: 'Whether an admin set it; false at its default' })
  overridden!: boolean;

  @ApiProperty({ type: String, nullable: true, example: null })
  updatedAt!: string | null;

  @ApiProperty(UPDATED_BY)
  updatedBy!: string | null;
}

/** Admin › App settings: the announcement, read-only maintenance and every limit. */
export class AdminSettingsResponseDto {
  @ApiProperty({ type: AdminAnnouncementDto, nullable: true })
  announcement!: AdminAnnouncementDto | null;

  @ApiProperty({ type: AdminMaintenanceDto })
  maintenance!: AdminMaintenanceDto;

  @ApiProperty({ type: [AdminLimitDto] })
  limits!: AdminLimitDto[];

  @ApiProperty({ example: 30, description: 'How long a server keeps the settings it read: a change applies everywhere within it' })
  cacheSeconds!: number;
}
