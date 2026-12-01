import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsIn, IsOptional } from 'class-validator';
import { StrictBoolean } from '@/common/validation';
import {
  REPORT_REASONS,
  REPORT_SEVERITIES,
  REPORT_SUBJECTS,
  type ReportReason,
  type ReportSeverity,
  type ReportSubject,
} from '@/database/entities';
import { ChatMessageDto } from '@/modules/ai/dto/chat.dto';

export const MODERATION_OUTCOMES = ['dismiss', 'uphold'] as const;
export type ModerationOutcome = (typeof MODERATION_OUTCOMES)[number];
export const MODERATION_HIDE_STATUSES = ['hidden', 'removed'] as const;
export type ModerationHideStatus = (typeof MODERATION_HIDE_STATUSES)[number];

export class ModerationReasonCountDto {
  @ApiProperty({ enum: REPORT_REASONS, example: 'violence' })
  reason!: ReportReason;

  @ApiProperty({ example: 2 })
  count!: number;
}

/** One report's AI pre-check, without who sent it. */
export class ModerationAiResultDto {
  @ApiProperty({ enum: REPORT_REASONS, example: 'violence' })
  reason!: ReportReason;

  @ApiProperty({ enum: REPORT_SUBJECTS, example: 'entry', description: 'The entry, or the AI chat shared under it' })
  subject!: ReportSubject;

  @ApiProperty({ enum: ['pending', 'checked', 'not_checked'], example: 'checked' })
  status!: 'pending' | 'checked' | 'not_checked';

  @ApiProperty({ enum: REPORT_SEVERITIES, nullable: true, example: 'high' })
  severity!: ReportSeverity | null;

  @ApiProperty({ type: String, nullable: true, example: 'A direct threat against a named group.' })
  rationale!: string | null;
}

export class ModerationWriterDto {
  @ApiProperty({ example: 2 })
  id!: number;

  @ApiProperty({ example: 'maya' })
  username!: string;

  @ApiProperty({ type: String, nullable: true, example: null, description: 'Until when sharing is suspended' })
  sharingSuspendedUntil!: string | null;

  @ApiProperty({ example: false })
  sharingBanned!: boolean;
}

export class ModerationEntryDto {
  @ApiProperty({ example: 42 })
  id!: number;

  @ApiProperty({ example: '2026-11-28' })
  date!: string;

  @ApiProperty({ type: String, nullable: true, example: null })
  title!: string | null;

  @ApiProperty({ example: 'The words reported.' })
  content!: string;

  @ApiProperty({ enum: ['plain', 'markdown'], example: 'plain' })
  format!: string;

  @ApiProperty({ enum: ['private', 'public', 'selected'], example: 'public' })
  visibility!: string;

  @ApiProperty({ enum: ['visible', 'hidden', 'under_review', 'removed'], example: 'visible' })
  moderationStatus!: string;

  @ApiProperty({ type: ModerationWriterDto })
  writer!: ModerationWriterDto;
}

/** The open reports of the AI chat shared under the entry, and the chat as it is shared now. */
export class ModerationAiChatDto {
  @ApiProperty({ example: 1, description: 'How many of the open reports are about the chat' })
  reportCount!: number;

  @ApiProperty({
    type: [ChatMessageDto],
    nullable: true,
    description: 'The shared copy’s messages, oldest first; null once its writer unshared it',
  })
  messages!: ChatMessageDto[] | null;

  @ApiProperty({ type: String, nullable: true, example: '2026-11-28T08:00:00.000Z' })
  sharedAt!: string | null;
}

/** The open reports about one entry (and the AI chat shared under it), gathered for one decision. */
export class ModerationCaseDto {
  @ApiProperty({ type: ModerationEntryDto })
  entry!: ModerationEntryDto;

  @ApiProperty({ type: [ModerationReasonCountDto], description: 'Each reason given, the most given first' })
  reasons!: ModerationReasonCountDto[];

  @ApiProperty({ example: 3, description: 'How many different readers reported it (accounts since purged included)' })
  reporterCount!: number;

  @ApiProperty({
    enum: REPORT_SEVERITIES,
    nullable: true,
    example: 'high',
    description: 'The highest severity the AI pre-check gave; null when no report was checked',
  })
  severity!: ReportSeverity | null;

  @ApiProperty({ type: [ModerationAiResultDto] })
  aiResults!: ModerationAiResultDto[];

  @ApiProperty({ type: [String], description: 'The reporters’ notes, without who wrote them' })
  notes!: string[];

  @ApiProperty({ example: '2026-11-28T09:00:00.000Z' })
  firstReportedAt!: string;

  @ApiProperty({
    type: ModerationAiChatDto,
    nullable: true,
    description: 'The reports of the AI chat shared under the entry; null when none is about it',
  })
  aiChat!: ModerationAiChatDto | null;
}

export class ModerationCasesResponseDto {
  @ApiProperty({
    type: [ModerationCaseDto],
    description: 'Entries with open reports, most severe first (high, medium, not checked yet, low, none), then the most reported; at most 50',
  })
  cases!: ModerationCaseDto[];
}

/**
 * An admin's decision on an entry's open reports: dismiss them, or uphold them with one or more actions, chosen each
 * time (no fixed ladder): ask the writer to make the entry private by a deadline, hide or remove the entry, remove
 * the AI chat shared under it, suspend the writer from sharing until a date, or ban them from sharing for good.
 */
export class ModerationDecisionDto {
  @ApiProperty({ enum: MODERATION_OUTCOMES, example: 'uphold' })
  @IsIn(MODERATION_OUTCOMES)
  outcome!: ModerationOutcome;

  @ApiPropertyOptional({
    enum: REPORT_REASONS,
    example: 'violence',
    description: 'The reason the writer is told; the reason most reports gave when left out',
  })
  @IsOptional()
  @IsIn(REPORT_REASONS)
  reason?: ReportReason;

  @ApiPropertyOptional({ example: '2026-12-02T23:59:59.000Z', description: 'Ask the writer to make it private by then' })
  @IsOptional()
  @IsDateString({ strict: true })
  privateBy?: string;

  @ApiPropertyOptional({ enum: MODERATION_HIDE_STATUSES, example: 'hidden', description: 'Take the entry out of the feed' })
  @IsOptional()
  @IsIn(MODERATION_HIDE_STATUSES)
  hide?: ModerationHideStatus;

  @ApiPropertyOptional({ example: '2026-12-29T23:59:59.000Z', description: 'Suspend the writer from sharing until then' })
  @IsOptional()
  @IsDateString({ strict: true })
  suspendUntil?: string;

  @ApiPropertyOptional({ example: false, description: 'Ban the writer from sharing for good' })
  @IsOptional()
  @StrictBoolean()
  ban?: boolean;

  @ApiPropertyOptional({
    example: false,
    description: 'Remove the AI chat shared under the entry, with its likes and comments (the writer may share it again)',
  })
  @IsOptional()
  @StrictBoolean()
  removeAiChat?: boolean;
}

export class ModerationDecisionResponseDto {
  @ApiProperty({ example: 42 })
  entryId!: number;

  @ApiProperty({ enum: MODERATION_OUTCOMES, example: 'uphold' })
  outcome!: ModerationOutcome;

  @ApiProperty({ example: 3, description: 'How many open reports the decision closed' })
  resolvedReports!: number;

  @ApiProperty({
    type: [String],
    example: ['request_private', 'suspend'],
    description: 'What the audit log recorded, in order',
  })
  actions!: string[];
}
