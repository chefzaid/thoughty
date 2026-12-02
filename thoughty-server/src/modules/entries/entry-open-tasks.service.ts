import { entryInDiarySql } from '@/common/entry-diaries';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Entry } from '@/database/entities';
import { addSameDayOrder, findTaskListItems } from '@/common/utils';
import type { GetOpenTasksQueryDto, OpenTaskDto, OpenTasksResponseDto } from './dto';
import {
  compareOpenTaskPositions,
  formatOpenTaskCursor,
  parseOpenTaskCursor,
  type OpenTaskPosition,
} from './entry-open-tasks.cursor';
import { readableEntrySql } from '@/common/content-lock';
import { SharedDiaryAccessService, type EntryReadScope } from '@/modules/shared-diaries/shared-diary-access.service';
import { entryAuthorOf, joinEntryAuthors } from './entry-author';

/** Entries read at a time while the tasks are counted. */
export const OPEN_TASKS_BATCH_SIZE = 200;
const DEFAULT_LIMIT = 50;

/**
 * The open tasks across the journal: the unticked task list items of the writer's Markdown entries,
 * newest entries first (in the journal's order within a day) and top to bottom in each entry.
 *
 * They are read from the entries themselves rather than kept in a table of their own, so no write path
 * (editing, importing, restoring a revision or from the recycle bin, opening a time capsule...) has to
 * keep one in step. Only entries whose text holds an empty box (`[ ]`) are read, a few at a time, which
 * keeps the cost to the entries with tasks still open. Sealed time capsules, the recycle bin and locked
 * entries (unless the request is unlocked) are left out; archived entries count, since their tasks are still to do.
 * The other members' entries of the diaries shared with the writer count too, each task saying who wrote its entry,
 * since any member ticks any of them (ADR 0026, slice 3), under the read scope of every journal-wide read: never
 * another member's sealed or locked entry, a blocked writer's, or one of a diary the writer left.
 */
@Injectable()
export class EntryOpenTasksService {
  constructor(
    @InjectRepository(Entry)
    private readonly entryRepository: Repository<Entry>,
    private readonly sharedDiaries: SharedDiaryAccessService,
  ) {}

  /**
   * One page of open tasks. With `after` (the `nextCursor` of the page before), the page starts right
   * after that task wherever it now stands, so ticking tasks on one page never skips any on the next:
   * an offset would have moved up by the tasks ticked. `page` (an offset) still opens a page directly.
   */
  async list(userId: number, query: GetOpenTasksQueryDto): Promise<OpenTasksResponseDto> {
    const limit = query.limit ?? DEFAULT_LIMIT;
    const after = query.after ? parseOpenTaskCursor(query.after) : null;
    const first = after ? 0 : ((query.page ?? 1) - 1) * limit;
    const tasks: OpenTaskDto[] = [];
    let last: OpenTaskPosition | null = null;
    let total = 0;
    let before = 0;
    const scope = await this.sharedDiaries.readScope(userId, query.diaryId);
    const shared = new Set(scope.sharedDiaryIds);

    for (let offset = 0; ; offset += OPEN_TASKS_BATCH_SIZE) {
      const entries = await this.findCandidates(scope, query.diaryId, offset);
      for (const entry of entries) {
        for (const item of findTaskListItems(entry.content)) {
          if (item.checked) {
            continue;
          }
          total += 1;
          const position = { date: entry.date, timeOfDay: entry.timeOfDay, index: entry.index, id: entry.id, line: item.line };
          if (after && compareOpenTaskPositions(position, after) <= 0) {
            before += 1;
          } else if (total - before > first && tasks.length < limit) {
            tasks.push({
              entryId: entry.id,
              date: entry.date,
              title: entry.title,
              line: item.line,
              text: item.text,
              // Another writer's entry is reached only through a shared diary, its home or one it is shown in (ADR 0027)
              ...(entry.byFormerMember || entry.userId !== userId || (entry.diaryId !== null && shared.has(entry.diaryId))
                ? { author: entryAuthorOf(entry, userId) }
                : {}),
            });
            last = position;
          }
        }
      }
      if (entries.length < OPEN_TASKS_BATCH_SIZE) {
        break;
      }
    }

    const following = total - before - first - tasks.length;
    const nextCursor = last && following > 0 ? formatOpenTaskCursor(last) : null;
    if (!after) {
      const page = query.page ?? 1;
      return { tasks, total, page, totalPages: Math.ceil(total / limit), nextCursor };
    }
    // The tasks before the cursor fill the pages before this one, so the page numbers stay whole
    const pagesBefore = Math.ceil(before / limit);
    return { tasks, total, page: pagesBefore + 1, totalPages: pagesBefore + Math.ceil((total - before) / limit), nextCursor };
  }

  /** A batch of the Markdown entries the writer may read, outside time capsules, whose text holds an empty box. */
  private findCandidates(scope: EntryReadScope, diaryId: number | undefined, offset: number): Promise<Entry[]> {
    const qb = joinEntryAuthors(
      this.entryRepository
        .createQueryBuilder('e')
        .select(['e.id', 'e.date', 'e.timeOfDay', 'e.index', 'e.title', 'e.content', 'e.userId', 'e.diaryId', 'e.byFormerMember']),
    )
      .where(scope.where, scope.parameters)
      .andWhere("e.format = 'markdown'")
      .andWhere('e.sealed_until IS NULL')
      .andWhere(readableEntrySql(scope.parameters.userId))
      .andWhere("strpos(e.content, '[ ]') > 0");
    if (diaryId) {
      qb.andWhere(entryInDiarySql('e', ':diaryId'), { diaryId });
    }
    return addSameDayOrder(qb.orderBy('e.date', 'DESC'), 'e')
      .addOrderBy('e.id', 'ASC')
      .offset(offset)
      .limit(OPEN_TASKS_BATCH_SIZE)
      .getMany();
  }
}
