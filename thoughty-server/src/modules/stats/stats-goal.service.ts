import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Not, Repository } from 'typeorm';
import { Diary, Entry } from '@/database/entities';
import { measureDiaryGoal, type DayWriting } from './diary-goal-progress';
import type { DiaryGoalProgressDto } from './dto';
import { ENTRY_WORDS_SQL } from './stats-sql';
import { readableEntrySql } from '@/common/content-lock';
import { entryDiaryIdsSql } from '@/common/entry-diaries';
import { WritersCalendarService } from '@/modules/writers-calendar';

interface DayRow {
  diaryId: number | string;
  day: string;
  entries: number | string;
  words: number | string;
}

/** Progress towards the writing goals of the writer's diaries, measured up to their own day. */
@Injectable()
export class StatsGoalService {
  constructor(
    @InjectRepository(Diary)
    private readonly diaryRepository: Repository<Diary>,
    @InjectRepository(Entry)
    private readonly entryRepository: Repository<Entry>,
    private readonly calendar: WritersCalendarService,
  ) {}

  /** The one diary's goal when `diaryId` is set, otherwise every diary's that has one, in diary order. */
  async analyze(userId: number, diaryId: number | undefined, today: string): Promise<DiaryGoalProgressDto[]> {
    const diaries = await this.diaryRepository.find({
      where: { userId, goalType: Not(IsNull()), ...(diaryId ? { id: diaryId } : {}) },
      order: { position: 'ASC', createdAt: 'ASC' },
    });
    if (diaries.length === 0) return [];
    const { weekStart } = await this.calendar.effective(userId);

    // Each diary counts the entries homed or shown in it, so one entry moves the goal of each of its diaries (ADR 0027)
    const rows = (await this.entryRepository.query(
      `SELECT shown.diary_id AS "diaryId", TO_CHAR(e.date, 'YYYY-MM-DD') AS day, COUNT(*) AS entries,
              COALESCE(SUM(${ENTRY_WORDS_SQL}), 0) AS words
         FROM entries e CROSS JOIN LATERAL (${entryDiaryIdsSql('e')}) shown(diary_id)
        WHERE e.user_id = $1 AND e.deleted_at IS NULL AND ${readableEntrySql(userId)}
          AND shown.diary_id = ANY($2::int[]) AND e.date <= $3
        GROUP BY shown.diary_id, e.date`,
      [userId, diaries.map((diary) => diary.id), today],
    )) as DayRow[];

    const daysByDiary = new Map<number, Map<string, DayWriting>>();
    for (const row of rows) {
      const id = Number(row.diaryId);
      const days = daysByDiary.get(id) ?? new Map<string, DayWriting>();
      days.set(row.day, { entries: Number(row.entries), words: Number(row.words) });
      daysByDiary.set(id, days);
    }

    return diaries.flatMap((diary) => {
      if (!diary.goalType || !diary.goalTarget) return [];
      return [{
        diaryId: diary.id,
        diaryName: diary.name,
        diaryIcon: diary.icon,
        goalType: diary.goalType,
        goalTarget: diary.goalTarget,
        ...measureDiaryGoal(diary.goalType, diary.goalTarget, daysByDiary.get(diary.id) ?? new Map(), today, weekStart),
      }];
    });
  }
}
