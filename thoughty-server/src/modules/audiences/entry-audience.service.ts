import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';
import { apiError } from '@/common/errors';
import type { RealtimeQueryRunner } from '@/common/realtime/realtime-events';
import type { EntryVisibilityLevel } from '@/database/entities';
import { assertApprovedFollowers, assertOwnLists, distinctIds } from './audience-checks';
import { ADD_ENTRY_AUDIENCE_SQL, CLEAR_ENTRY_AUDIENCE_SQL, ENTRY_AUDIENCE_SQL } from './audiences.sql';
import type { AudienceListRefDto, AudienceWriterDto, EntryAudienceDto, EntryAudienceInputDto } from './dto';

/**
 * What saving an entry does to who it is shared with: nothing (`keep`, an entry shared with selected people saved
 * without a new audience), take every reader away (`clear`, any other visibility), or name new ones (`replace`).
 */
export type AudiencePlan =
  | { readonly kind: 'keep' }
  | { readonly kind: 'clear' }
  | { readonly kind: 'replace'; readonly readerIds: number[]; readonly listIds: number[] };

interface EntryAudienceRow {
  readers: AudienceWriterDto[];
  lists: AudienceListRefDto[];
  reader_ids: number[];
}

/**
 * The readers of entries shared with selected people (`entry_readers`, `entry_reader_lists`): checked before the
 * entry is saved, stored once it is, and shown to its writer alone.
 */
@Injectable()
export class EntryAudienceService {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  /**
   * Checks the audience a save asks for, before anything is written. A visibility other than `selected` clears the
   * readers of an entry that was shared with selected people (`currentVisibility`). `selected` takes the audience given, which must name someone (`400 AUDIENCE_REQUIRED`), only
   * approved followers (`400 AUDIENCE_NOT_FOLLOWER`) and only the writer's lists (`404 READER_LIST_NOT_FOUND`);
   * without one, an entry already shared with selected people keeps its readers and any other asks for one.
   */
  async plan(
    userId: number,
    visibility: EntryVisibilityLevel,
    audience: EntryAudienceInputDto | undefined,
    currentVisibility?: EntryVisibilityLevel,
  ): Promise<AudiencePlan> {
    if (visibility !== 'selected') return { kind: currentVisibility === 'selected' ? 'clear' : 'keep' };
    if (!audience) {
      if (currentVisibility === 'selected') return { kind: 'keep' };
      throw apiError(BadRequestException, 'AUDIENCE_REQUIRED');
    }
    const readerIds = distinctIds(audience.readerIds);
    const listIds = distinctIds(audience.listIds);
    if (readerIds.length === 0 && listIds.length === 0) {
      throw apiError(BadRequestException, 'AUDIENCE_REQUIRED');
    }
    await assertApprovedFollowers(this.dataSource, userId, readerIds);
    await assertOwnLists(this.dataSource, userId, listIds);
    return { kind: 'replace', readerIds, listIds };
  }

  /** Stores what {@link plan} decided for the entries just saved, in one transaction unless `runner` is one. */
  async apply(entryIds: readonly number[], plan: AudiencePlan, runner?: RealtimeQueryRunner): Promise<void> {
    if (plan.kind === 'keep' || entryIds.length === 0) return;
    if (runner) return storeAudience(runner, entryIds, plan);
    await this.dataSource.transaction((manager) => storeAudience(manager, entryIds, plan));
  }

  /** Who the writer's entry is shared with; `404 ENTRY_NOT_FOUND` for anyone else's or one in the recycle bin. */
  async find(userId: number, entryId: number): Promise<EntryAudienceDto> {
    const [row] = (await this.dataSource.query(ENTRY_AUDIENCE_SQL, [userId, entryId])) as EntryAudienceRow[];
    if (!row) {
      throw apiError(NotFoundException, 'ENTRY_NOT_FOUND');
    }
    return {
      readers: row.readers.map((reader) => ({ ...reader, id: Number(reader.id) })),
      lists: row.lists.map((list) => ({ ...list, id: Number(list.id) })),
      readerIds: row.reader_ids.map(Number),
    };
  }
}

async function storeAudience(
  runner: RealtimeQueryRunner,
  entryIds: readonly number[],
  plan: Exclude<AudiencePlan, { kind: 'keep' }>,
): Promise<void> {
  await runner.query(CLEAR_ENTRY_AUDIENCE_SQL, [entryIds]);
  if (plan.kind === 'replace') {
    await runner.query(ADD_ENTRY_AUDIENCE_SQL, [entryIds, plan.readerIds, plan.listIds]);
  }
}
