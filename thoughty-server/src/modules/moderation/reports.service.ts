import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { Repository } from 'typeorm';
import { apiError } from '@/common/errors';
import { FeatureFlagsService } from '@/common/feature-flags';
import { Entry, EntryReport } from '@/database/entities';
import { findFeedVisibleEntry } from '@/modules/social/public-feed-visibility';
import type { EntryReportResponseDto, ReportEntryDto } from './dto';
import { moderationApiKey } from './moderation-precheck';

/**
 * Readers reporting entries shared with them. A report waits for the AI pre-check (`pending`, which the worker runs)
 * when the deployment has a shared key and the `ai` flag is on, and queues `not_checked` otherwise.
 */
@Injectable()
export class ReportsService {
  constructor(
    @InjectRepository(Entry)
    private readonly entryRepository: Repository<Entry>,
    @InjectRepository(EntryReport)
    private readonly reportRepository: Repository<EntryReport>,
    private readonly featureFlags: FeatureFlagsService,
  ) {}

  /**
   * Reports an entry the reader may read in the feed (the shared rule: public, or shared with them), once. Their own
   * entry is refused (`400 REPORT_OWN_ENTRY`) and a second report of the same entry too (`409 REPORT_ALREADY_SENT`);
   * any other entry answers as missing, as every social route does.
   */
  async report(userId: number, entryId: number, { reason, note }: ReportEntryDto): Promise<EntryReportResponseDto> {
    const entry = await findFeedVisibleEntry(this.entryRepository, entryId, userId);
    if (entry.userId === userId) {
      throw apiError(BadRequestException, 'REPORT_OWN_ENTRY');
    }
    const aiStatus = moderationApiKey() && (await this.featureFlags.isEnabled('ai')) ? 'pending' : 'not_checked';
    const rows = (await this.reportRepository.query(
      `INSERT INTO entry_reports (entry_id, reporter_id, reason, note, ai_status)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT ON CONSTRAINT uq_entry_reports_entry_reporter DO NOTHING
       RETURNING created_at`,
      [entryId, userId, reason, note ?? null, aiStatus],
    )) as { created_at: Date }[];
    if (rows.length === 0) {
      throw apiError(ConflictException, 'REPORT_ALREADY_SENT');
    }
    return { entryId, reason, reportedAt: new Date(rows[0].created_at).toISOString() };
  }
}
