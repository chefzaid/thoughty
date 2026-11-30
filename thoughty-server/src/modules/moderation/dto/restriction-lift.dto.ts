import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { REPORT_REASONS, type ReportReason } from '@/database/entities';

/** How long an admin's note on a lift may be. */
export const LIFT_NOTE_MAX_LENGTH = 500;

/** What a lift can clear. */
export const LIFTED_RESTRICTIONS = ['suspension', 'ban'] as const;
export type LiftedRestriction = (typeof LIFTED_RESTRICTIONS)[number];

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

/** The decision a restriction came from: the reported entry (null once deleted), the reason and when. */
export class RestrictionCaseDto {
  @ApiProperty({ enum: ['suspend', 'ban'], example: 'suspend' })
  action!: 'suspend' | 'ban';

  @ApiProperty({ type: Number, nullable: true, example: 42, description: 'The reported entry; null once deleted' })
  entryId!: number | null;

  @ApiProperty({ type: String, nullable: true, example: '2026-11-28' })
  entryDate!: string | null;

  @ApiProperty({ type: String, nullable: true, example: 'Out loud' })
  entryTitle!: string | null;

  @ApiProperty({ enum: REPORT_REASONS, nullable: true, example: 'violence' })
  reason!: ReportReason | null;

  @ApiProperty({ example: '2026-11-29T09:00:00.000Z' })
  decidedAt!: string;
}

/** A writer moderation keeps from sharing right now. */
export class RestrictedWriterDto {
  @ApiProperty({ example: 2 })
  id!: number;

  @ApiProperty({ example: 'maya' })
  username!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    example: '2026-12-29T23:59:59.000Z',
    description: 'Until when sharing is suspended; null when not suspended',
  })
  sharingSuspendedUntil!: string | null;

  @ApiProperty({ type: String, nullable: true, example: null, description: 'When the writer was banned from sharing' })
  sharingBannedAt!: string | null;

  @ApiProperty({
    type: RestrictionCaseDto,
    nullable: true,
    description: 'The decision behind it (the latest ban, else the latest suspension); null when none is logged',
  })
  restrictionCase!: RestrictionCaseDto | null;
}

export class RestrictedWritersResponseDto {
  @ApiProperty({
    type: [RestrictedWriterDto],
    description: 'Writers suspended or banned from sharing now, the most recently restricted first; at most 100',
  })
  writers!: RestrictedWriterDto[];
}

/** An admin lifting a writer's suspension or ban, with the note the audit log keeps. */
export class LiftRestrictionDto {
  @ApiProperty({
    maxLength: LIFT_NOTE_MAX_LENGTH,
    example: 'Appeal by message upheld: the entry quoted a song.',
    description: 'Why the restriction is lifted; required, kept in the audit log for admins alone',
  })
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(LIFT_NOTE_MAX_LENGTH)
  note!: string;
}

export class LiftRestrictionResponseDto {
  @ApiProperty({ example: 2 })
  writerId!: number;

  @ApiProperty({ enum: LIFTED_RESTRICTIONS, isArray: true, example: ['suspension'], description: 'What the lift cleared' })
  lifted!: LiftedRestriction[];

  @ApiProperty({ example: '2026-11-29T09:00:00.000Z' })
  liftedAt!: string;
}
