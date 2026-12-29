import { Injectable } from '@nestjs/common';
import { EntriesQueryService, type OnThisDayEntry } from '@/modules/entries';
import type { LifeMonthLog, LifeMonthScores } from '@/modules/life/life-month';
import { summarizeWriting, type WritingSummary, YearReviewService } from '@/modules/review';
import { monthRange, type RecapMonth } from './monthly-recap-schedule';

/** Tags the recap names at most. */
export const RECAP_TOP_TAGS = 3;

/** One month of writing, as the monthly recap email tells it. */
export interface MonthlyRecap extends RecapMonth, WritingSummary {
  diaryId: number | null;
  /** One entry from the same calendar month in an earlier year. */
  memory: OnThisDayEntry | null;
  /** While Life tracking is on, each non-sensitive log's items of the month; none otherwise. */
  lifeLogs: LifeMonthLog[];
  /** While Life tracking is on, the month's weighted life score and each non-sensitive area's score; null otherwise. */
  lifeScores?: LifeMonthScores | null;
}

/**
 * Gathers a month's recap from what the year in review and Highlights already read: the month's entries
 * (recycle bin left out) and one memory of that month in an earlier year.
 */
@Injectable()
export class MonthlyRecapService {
  constructor(
    private readonly yearReviewService: YearReviewService,
    private readonly entriesQueryService: EntriesQueryService,
  ) {}

  /** The month's recap, or null when the writer neither wrote that month, has a memory of it, nor tracked anything in it. */
  async build(
    userId: number,
    month: RecapMonth,
    diaryId: number | null,
    lifeLogs: LifeMonthLog[] = [],
    lifeScores: LifeMonthScores | null = null,
  ): Promise<MonthlyRecap | null> {
    const [entries, memory] = await Promise.all([
      this.yearReviewService.loadEntries(userId, monthRange(month), diaryId ?? undefined),
      this.entriesQueryService.findMonthMemory(userId, { ...month, diaryId }),
    ]);
    const scored = lifeScores && lifeScores.areas.length > 0 ? lifeScores : null;
    if (entries.length === 0 && !memory && lifeLogs.length === 0 && !scored) {
      return null;
    }

    return { ...month, diaryId, ...summarizeWriting(entries, RECAP_TOP_TAGS), memory, lifeLogs, ...(scored ? { lifeScores: scored } : {}) };
  }
}
