import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { REPORT_REASONS, type ReportReason } from '@/database/entities';

/** How long a reporter's note may be. */
export const REPORT_NOTE_MAX_LENGTH = 500;

const trimToNull = ({ value }: { value: unknown }) => {
  if (typeof value !== 'string') return value;
  return value.trim() || null;
};

/** A reader reporting an entry shared with them: why, and an optional note for the admin. */
export class ReportEntryDto {
  @ApiProperty({ enum: REPORT_REASONS, example: 'violence' })
  @IsIn(REPORT_REASONS)
  reason!: ReportReason;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    maxLength: REPORT_NOTE_MAX_LENGTH,
    example: 'It names a place and a day.',
    description: 'Read by the admin alone, never by the writer nor the AI pre-check; blank counts as none',
  })
  @IsOptional()
  @Transform(trimToNull)
  @IsString()
  @MaxLength(REPORT_NOTE_MAX_LENGTH)
  note?: string | null;
}

export class EntryReportResponseDto {
  @ApiProperty({ example: 42 })
  entryId!: number;

  @ApiProperty({ enum: REPORT_REASONS, example: 'violence' })
  reason!: ReportReason;

  @ApiProperty({ example: '2026-11-29T09:00:00.000Z' })
  reportedAt!: string;
}
