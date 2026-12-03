import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsISO8601, IsOptional, IsString, MaxLength } from 'class-validator';
import {
  ANNOUNCEMENT_SEVERITIES,
  ANNOUNCEMENT_TEXT_MAX_LENGTH,
  APP_LIMIT_KEYS,
  MAINTENANCE_MESSAGE_MAX_LENGTH,
  type AnnouncementSeverity,
  type AppLimitKey,
} from '@/common/app-settings';
import { StrictBoolean, StrictInt } from '@/common/validation';

/** How long an admin's note on an app-wide setting's change may be. */
export const ADMIN_SETTING_NOTE_MAX_LENGTH = 500;

/**
 * Plain text as an admin typed it: line breaks kept as `\n`, other control characters taken out, trimmed. It is
 * stored and shown as text, never as markup, so `<b>` reads as those three characters.
 */
export function toPlainText({ value }: { value: unknown }): unknown {
  if (typeof value !== 'string') return value;
  return value
    .replaceAll(/\r\n?/g, '\n')
    .replaceAll(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f​-‏‪-‮⁦-⁩]/g, '')
    .trim();
}

const NOTE_DESCRIPTION = 'Why, for admins alone: kept in the admin log with the change, never shown to writers';

/** The admin's optional note on a change. */
export class AdminSettingNoteDto {
  @ApiPropertyOptional({ type: String, nullable: true, maxLength: ADMIN_SETTING_NOTE_MAX_LENGTH, example: 'Database upgrade', description: NOTE_DESCRIPTION })
  @IsOptional()
  @Transform(toPlainText)
  @IsString()
  @MaxLength(ADMIN_SETTING_NOTE_MAX_LENGTH)
  note?: string | null;
}

/** Publishing an announcement, which replaces the one before and shows again to writers who dismissed that one. */
export class PublishAnnouncementDto extends AdminSettingNoteDto {
  @ApiProperty({ maxLength: ANNOUNCEMENT_TEXT_MAX_LENGTH, example: 'Thoughty will be read-only on Sunday from 9:00 to 9:30 UTC.', description: 'Plain text in English; may be empty when another language is not' })
  @Transform(toPlainText)
  @IsString()
  @MaxLength(ANNOUNCEMENT_TEXT_MAX_LENGTH)
  en!: string;

  @ApiProperty({ maxLength: ANNOUNCEMENT_TEXT_MAX_LENGTH, example: 'Thoughty sera en lecture seule dimanche de 9 h à 9 h 30 UTC.', description: 'Plain text in French; may be empty when another language is not' })
  @Transform(toPlainText)
  @IsString()
  @MaxLength(ANNOUNCEMENT_TEXT_MAX_LENGTH)
  fr!: string;

  @ApiPropertyOptional({ maxLength: ANNOUNCEMENT_TEXT_MAX_LENGTH, default: '', example: 'Thoughty estará en modo de solo lectura el domingo de 9:00 a 9:30 UTC.', description: 'Plain text in Spanish; empty or left out when another language is not' })
  @IsOptional()
  @Transform(toPlainText)
  @IsString()
  @MaxLength(ANNOUNCEMENT_TEXT_MAX_LENGTH)
  es?: string;

  @ApiPropertyOptional({ enum: ANNOUNCEMENT_SEVERITIES, default: 'info', example: 'warning' })
  @IsOptional()
  @IsIn(ANNOUNCEMENT_SEVERITIES)
  severity?: AnnouncementSeverity;

  @ApiPropertyOptional({ type: String, nullable: true, example: '2026-12-06T10:00:00.000Z', description: 'When it stops showing, in the future; none to show it until unpublished' })
  @IsOptional()
  @IsISO8601({ strict: true })
  endsAt?: string | null;
}

/** Turning read-only maintenance on (or changing its message while on) or off. */
export class SetMaintenanceDto extends AdminSettingNoteDto {
  @ApiProperty({ example: true, description: 'true makes the API read-only, false opens it again' })
  @StrictBoolean()
  readOnly!: boolean;

  @ApiPropertyOptional({ type: String, nullable: true, maxLength: MAINTENANCE_MESSAGE_MAX_LENGTH, example: 'Back by 10:00 UTC.', description: 'Shown to writers as written, beside the app’s own words; ignored when turning it off' })
  @IsOptional()
  @Transform(toPlainText)
  @IsString()
  @MaxLength(MAINTENANCE_MESSAGE_MAX_LENGTH)
  message?: string | null;
}

export class AppLimitParamsDto {
  @ApiProperty({ enum: APP_LIMIT_KEYS, example: 'pushDevices' })
  @IsIn(APP_LIMIT_KEYS)
  key!: AppLimitKey;
}

/** A limit's new value, within its bounds (checked by the service, `ADMIN_LIMIT_OUT_OF_RANGE`). */
export class SetAppLimitDto extends AdminSettingNoteDto {
  @ApiProperty({ example: 5, description: 'A whole number between the limit’s minimum and maximum' })
  @StrictInt()
  value!: number;
}
