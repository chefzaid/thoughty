import { Injectable, Optional } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { aiReadableEntrySql } from '@/common/diary-ai';
import { FeatureFlagsService } from '@/common/feature-flags';
import { AiModelDefaultsService } from '@/modules/ai/ai-model-defaults.service';
import { AiUsageService } from '@/modules/ai/ai-usage.service';
import type { ReportReason, ReportSubject } from '@/database/entities';
import { precheckEntry } from './moderation-precheck';
import { HIDE_OVERDUE_SQL } from './moderation-cases.sql';

/** How many reports one run pre-checks, and how many deadlines it settles. */
export const PRECHECK_BATCH_SIZE = 20;
export const DEADLINE_BATCH_SIZE = 100;

interface PendingReportRow {
  id: number;
  reason: ReportReason;
  subject: ReportSubject;
  title: string | null;
  /** Null for an AI chat unshared since it was reported. */
  content: string | null;
  ai_readable: boolean;
}

/**
 * What the pre-check reads of a report: the entry's title and text, or, for a report of the AI chat shared under it,
 * the chat's messages one after the other ("Writer:" and "AI:"), without the entry's title.
 */
const PENDING_REPORTS_SQL = `
  SELECT r.id, r.reason, r.subject,
         CASE WHEN r.subject = 'entry' THEN e.title END AS title,
         CASE WHEN r.subject = 'entry' THEN e.content ELSE (
           SELECT string_agg(CASE m.value->>'role' WHEN 'user' THEN 'Writer: ' ELSE 'AI: ' END || (m.value->>'content'),
                             E'\n\n' ORDER BY m.ordinality)
             FROM shared_ai_chats sc
             CROSS JOIN LATERAL jsonb_array_elements(sc.messages) WITH ORDINALITY AS m(value, ordinality)
            WHERE sc.entry_id = r.entry_id
         ) END AS content,
         ${aiReadableEntrySql('e')} AS ai_readable
    FROM entry_reports r JOIN entries e ON e.id = r.entry_id
   WHERE r.ai_status = 'pending'
   ORDER BY r.id
   LIMIT $1`;

/**
 * The moderation work the background worker does: the AI pre-check of new reports, and hiding the entries whose
 * writer was asked to make them private and did not by the deadline.
 */
@Injectable()
export class ModerationQueueService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly featureFlags: FeatureFlagsService,
    private readonly modelDefaults: AiModelDefaultsService,
    @Optional() private readonly usageService?: AiUsageService,
  ) {}

  /**
   * Classifies the reports waiting for it, the oldest first; returns how many it settled. A report is `not_checked`
   * when the `ai` flag is off, when the entry's diary keeps its entries from AI (off, ask each time, or the writer's
   * own model), when the AI chat it reports was unshared meanwhile, or when the provider fails or answers something
   * else than asked; it stays in the queue either way.
   * What each answer used is recorded for the `moderation` task on the deployment's key, for no writer.
   */
  async precheckPending(limit = PRECHECK_BATCH_SIZE): Promise<number> {
    const rows = (await this.dataSource.query(PENDING_REPORTS_SQL, [limit])) as PendingReportRow[];
    if (rows.length === 0) return 0;
    const aiOn = await this.featureFlags.isEnabled('ai');
    const model = await this.modelDefaults.modelFor('moderation');
    const onUsage = this.usageService?.reporter({ userId: null, source: 'server', task: 'moderation' });
    for (const row of rows) {
      const content = row.content;
      const result =
        aiOn && row.ai_readable && content !== null
          ? await precheckEntry(row.reason, { title: row.title, content, subject: row.subject }, model, onUsage)
          : null;
      await this.dataSource.query(
        `UPDATE entry_reports SET ai_status = $2, ai_severity = $3, ai_rationale = $4, ai_model = $5
          WHERE id = $1 AND ai_status = 'pending'`,
        [
          row.id,
          result ? 'checked' : 'not_checked',
          result?.severity ?? null,
          result?.rationale ?? null,
          result?.model ?? null,
        ],
      );
    }
    return rows.length;
  }

  /** Settles the deadlines that passed and hides the entries still shared; how many of each. */
  async hideOverdue(now = new Date(), limit = DEADLINE_BATCH_SIZE): Promise<{ settled: number; hidden: number }> {
    const [row] = (await this.dataSource.query(HIDE_OVERDUE_SQL, [now, limit])) as {
      settled: number;
      hidden: number;
    }[];
    return { settled: Number(row?.settled ?? 0), hidden: Number(row?.hidden ?? 0) };
  }
}
