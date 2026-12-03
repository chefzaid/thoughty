import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';
import { ANNOUNCEMENT_SEVERITIES, type AnnouncementSeverity } from '@/common/app-settings';

/** The announcement every signed-in writer sees, until they dismiss it or its end passes. */
export class AnnouncementDto {
  @ApiProperty({ example: '6c8f1f9e-0d5b-4a5e-9d7a-1c2b3d4e5f60', description: 'New with each publication' })
  id!: string;

  @ApiProperty({ example: 'Thoughty will be read-only on Sunday from 9:00 to 9:30 UTC.', description: 'Plain text, possibly empty; show another language then' })
  en!: string;

  @ApiProperty({ example: 'Thoughty sera en lecture seule dimanche de 9 h à 9 h 30 UTC.', description: 'Plain text, possibly empty; show another language then' })
  fr!: string;

  @ApiProperty({ example: 'Thoughty estará en modo de solo lectura el domingo de 9:00 a 9:30 UTC.', description: 'Plain text, possibly empty; show another language then' })
  es!: string;

  @ApiProperty({ enum: ANNOUNCEMENT_SEVERITIES, example: 'info' })
  severity!: AnnouncementSeverity;

  @ApiProperty({ type: String, nullable: true, example: null })
  endsAt!: string | null;

  @ApiProperty({ example: '2026-12-01T09:00:00.000Z' })
  publishedAt!: string;

  @ApiProperty({ example: false, description: 'Whether this writer dismissed this announcement' })
  dismissed!: boolean;
}

export class MaintenanceStatusDto {
  @ApiProperty({ example: false, description: 'Whether the API refuses writes now (`503 MAINTENANCE_READ_ONLY`)' })
  readOnly!: boolean;

  @ApiProperty({ type: String, nullable: true, example: null, description: 'The admin’s message, plain text; null for the app’s own words' })
  message!: string | null;

  @ApiProperty({ type: String, nullable: true, example: null })
  since!: string | null;
}

/** The limits in effect, for the app to say them where it shows a limit. */
export class AppLimitsDto {
  @ApiProperty({ example: 5, description: 'Largest new image, audio, PDF or text file, in megabytes' })
  uploadFileMb!: number;

  @ApiProperty({ example: 50, description: 'Largest new video, in megabytes' })
  uploadVideoMb!: number;

  @ApiProperty({ example: 50, description: 'Largest ZIP file a Markdown archive import takes, in megabytes' })
  importArchiveMb!: number;

  @ApiProperty({ example: 10, description: 'Devices with the writing reminder on, per writer' })
  pushDevices!: number;

  @ApiProperty({ example: 20, description: 'Writers in a group conversation, its creator included' })
  groupMembers!: number;

  @ApiProperty({ example: 20, description: 'Writers in a shared diary, its owner and pending invites included' })
  sharedDiaryMembers!: number;

  @ApiProperty({ example: 20, description: 'Invites to shared diaries a writer may send per hour' })
  diaryInvitesPerHour!: number;

  @ApiProperty({ example: 10, description: 'Message requests a writer may send per hour' })
  messageRequestsPerHour!: number;
}

/** What the app needs to know of the deployment's app-wide settings. */
export class AppStatusDto {
  @ApiProperty({ type: AnnouncementDto, nullable: true, description: 'Null while none is published or its end has passed' })
  announcement!: AnnouncementDto | null;

  @ApiProperty({ type: MaintenanceStatusDto })
  maintenance!: MaintenanceStatusDto;

  @ApiProperty({ type: AppLimitsDto })
  limits!: AppLimitsDto;
}

export class DismissAnnouncementDto {
  @ApiProperty({ example: '6c8f1f9e-0d5b-4a5e-9d7a-1c2b3d4e5f60', description: 'The id of the announcement shown' })
  @IsUUID()
  id!: string;
}

export class AnnouncementDismissedDto {
  @ApiProperty({ example: '6c8f1f9e-0d5b-4a5e-9d7a-1c2b3d4e5f60' })
  id!: string;

  @ApiProperty({ example: true })
  dismissed!: boolean;
}
