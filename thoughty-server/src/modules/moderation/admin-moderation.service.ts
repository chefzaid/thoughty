import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource, type EntityManager } from 'typeorm';
import { apiError } from '@/common/errors';
import type { ModerationActionKind, ReportReason, ReportSeverity, ReportSubject } from '@/database/entities';
import type {
  ModerationCaseDto,
  ModerationCasesResponseDto,
  ModerationDecisionDto,
  ModerationDecisionResponseDto,
} from './dto';
import { OPEN_CASES_SQL, type OpenCaseRow } from './moderation-cases.sql';

/** How many cases the queue lists at once. */
export const MODERATION_QUEUE_LIMIT = 50;

const SEVERITY_BY_RANK: Record<number, ReportSeverity> = { 0: 'none', 1: 'low', 3: 'medium', 4: 'high' };

const toIso = (value: Date | null): string | null => (value === null ? null : new Date(value).toISOString());

function toCase(row: OpenCaseRow): ModerationCaseDto {
  return {
    entry: {
      id: Number(row.entry_id),
      date: row.entry_date,
      title: row.title,
      content: row.content,
      format: row.format,
      visibility: row.visibility,
      moderationStatus: row.moderation_status,
      writer: {
        id: Number(row.writer_id),
        username: row.username,
        sharingSuspendedUntil: toIso(row.sharing_suspended_until),
        sharingBanned: row.sharing_banned_at !== null,
      },
    },
    reasons: row.reasons.map(({ reason, count }) => ({ reason: reason as ReportReason, count: Number(count) })),
    reporterCount: Number(row.reporter_count),
    severity: row.checked_rank === null ? null : SEVERITY_BY_RANK[Number(row.checked_rank)],
    aiResults: row.ai_results.map((result) => ({
      reason: result.reason as ReportReason,
      subject: result.subject as ReportSubject,
      status: result.status as 'pending' | 'checked' | 'not_checked',
      severity: result.severity as ReportSeverity | null,
      rationale: result.rationale,
    })),
    notes: row.notes,
    firstReportedAt: new Date(row.first_reported_at).toISOString(),
    aiChat:
      Number(row.ai_chat_report_count) > 0
        ? {
            reportCount: Number(row.ai_chat_report_count),
            messages: row.ai_chat_messages?.map(({ role, content }) => ({ role, content })) ?? null,
            sharedAt: toIso(row.ai_chat_shared_at),
          }
        : null,
  };
}

interface PlannedAction {
  action: ModerationActionKind;
  deadline?: Date;
  until?: Date;
}

/** A date the admin chose, which must come after now (`400 MODERATION_DATE_IN_PAST`). */
function futureDate(value: string, now: Date): Date {
  const date = new Date(value);
  if (!(date.getTime() > now.getTime())) {
    throw apiError(BadRequestException, 'MODERATION_DATE_IN_PAST');
  }
  return date;
}

/**
 * The actions a decision takes, in the order they are logged: none to dismiss; at least one to uphold, a suspension
 * and a ban never together (`400 MODERATION_ACTION_REQUIRED` otherwise).
 */
export function planActions(dto: ModerationDecisionDto, now: Date): PlannedAction[] {
  const actions: PlannedAction[] = [];
  if (dto.privateBy !== undefined) actions.push({ action: 'request_private', deadline: futureDate(dto.privateBy, now) });
  if (dto.hide !== undefined) actions.push({ action: dto.hide === 'removed' ? 'remove_entry' : 'hide_entry' });
  if (dto.removeAiChat === true) actions.push({ action: 'remove_ai_chat' });
  if (dto.suspendUntil !== undefined) actions.push({ action: 'suspend', until: futureDate(dto.suspendUntil, now) });
  if (dto.ban === true) actions.push({ action: 'ban' });
  const suspendsAndBans = dto.suspendUntil !== undefined && dto.ban === true;
  if ((dto.outcome === 'dismiss') !== (actions.length === 0) || suspendsAndBans) {
    throw apiError(BadRequestException, 'MODERATION_ACTION_REQUIRED');
  }
  return dto.outcome === 'dismiss' ? [{ action: 'dismiss' }] : actions;
}

/** The admin's queue of reported entries and their decisions, every one written to the audit log. */
@Injectable()
export class AdminModerationService {
  constructor(private readonly dataSource: DataSource) {}

  async listOpen(): Promise<ModerationCasesResponseDto> {
    const rows = (await this.dataSource.query(OPEN_CASES_SQL, [MODERATION_QUEUE_LIMIT])) as OpenCaseRow[];
    return { cases: rows.map(toCase) };
  }

  /**
   * Closes every open report on the entry as dismissed or upheld, takes the actions chosen and logs each one with the
   * admin who took it. The reports are locked first, so two admins deciding at once cannot both act; an entry with
   * no open report answers `404 MODERATION_CASE_NOT_FOUND`.
   */
  async decide(adminId: number, entryId: number, dto: ModerationDecisionDto): Promise<ModerationDecisionResponseDto> {
    const now = new Date();
    const planned = planActions(dto, now);
    return this.dataSource.transaction(async (manager) => {
      const reports = (await manager.query(
        `SELECT r.id, r.reason, e.user_id AS writer_id
           FROM entry_reports r JOIN entries e ON e.id = r.entry_id
          WHERE r.entry_id = $1 AND r.status = 'open'
          ORDER BY r.id
            FOR UPDATE OF r`,
        [entryId],
      )) as { id: number; reason: ReportReason; writer_id: number }[];
      if (reports.length === 0) {
        throw apiError(NotFoundException, 'MODERATION_CASE_NOT_FOUND');
      }
      const writerId = Number(reports[0].writer_id);
      const reason = dto.outcome === 'dismiss' ? null : (dto.reason ?? mostGivenReason(reports));
      await manager.query(
        `UPDATE entry_reports SET status = $2, resolved_at = $3 WHERE id = ANY($1::int[])`,
        [reports.map((report) => report.id), dto.outcome === 'dismiss' ? 'dismissed' : 'upheld', now],
      );
      for (const action of planned) {
        await applyAction(manager, writerId, entryId, action, now);
        await manager.query(
          `INSERT INTO moderation_actions (admin_id, writer_id, entry_id, action, reason, deadline, until, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
          [adminId, writerId, entryId, action.action, reason, action.deadline ?? null, action.until ?? null, now],
        );
      }
      return {
        entryId,
        outcome: dto.outcome,
        resolvedReports: reports.length,
        actions: planned.map((action) => action.action),
      };
    });
  }
}

/** The reason most of the reports gave; the earliest given among equals. */
function mostGivenReason(reports: readonly { reason: ReportReason }[]): ReportReason {
  const counts = new Map<ReportReason, number>();
  for (const { reason } of reports) counts.set(reason, (counts.get(reason) ?? 0) + 1);
  let best = reports[0].reason;
  for (const [reason, count] of counts) if (count > (counts.get(best) ?? 0)) best = reason;
  return best;
}

/** What an upheld action changes, beyond its line in the audit log. */
async function applyAction(
  manager: EntityManager,
  writerId: number,
  entryId: number,
  { action, until }: PlannedAction,
  now: Date,
): Promise<void> {
  if (action === 'hide_entry' || action === 'remove_entry') {
    await manager.query(`UPDATE entries SET moderation_status = $2 WHERE id = $1`, [
      entryId,
      action === 'remove_entry' ? 'removed' : 'hidden',
    ]);
  } else if (action === 'remove_ai_chat') {
    // Its likes and comments go with it; the writer may share the chat again
    await manager.query(`DELETE FROM shared_ai_chats WHERE entry_id = $1`, [entryId]);
  } else if (action === 'suspend') {
    await manager.query(`UPDATE users SET sharing_suspended_until = $2 WHERE id = $1`, [writerId, until]);
  } else if (action === 'ban') {
    await manager.query(`UPDATE users SET sharing_banned_at = COALESCE(sharing_banned_at, $2) WHERE id = $1`, [
      writerId,
      now,
    ]);
  }
}
