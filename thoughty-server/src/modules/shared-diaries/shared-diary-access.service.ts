import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource, EntityManager } from 'typeorm';
import { Entry } from '@/database/entities';
import { FeatureFlagsService } from '@/common/feature-flags';
import { entryAccessSql, entryReadableSql, sharedDiaryIdsSql, sharedEntrySql, sharedListScopeSql } from '@/common/shared-diaries';

export interface FindEntryOptions {
  /** Look in the recycle bin too. */
  readonly withDeleted?: boolean;
  /** Lock the row until the transaction ends. */
  readonly lock?: boolean;
  /** Read with this transaction's manager instead of the data source. */
  readonly manager?: EntityManager;
}

/** What a journal-wide read (the list, search, the calendar, links) holds for a writer. */
export interface EntryReadScope {
  /** SQL on the entries `e`, reading the bound parameters `:userId` and `:sharedDiaryIds`. */
  readonly where: string;
  readonly parameters: { readonly userId: number; readonly sharedDiaryIds: number[] };
  /** The diaries shared with the writer whose other members' entries the read holds (none: their own only). */
  readonly sharedDiaryIds: readonly number[];
}

/** The read scope of `SharedDiaryAccessService.readScope`, from the diaries already known to be shared with the writer. */
export function entryReadScope(userId: number, shared: readonly number[], diaryId?: number | null): EntryReadScope {
  const sharedDiaryIds = diaryId ? shared.filter((id) => id === diaryId) : [...shared];
  return {
    where: sharedDiaryIds.length > 0 ? sharedListScopeSql('e', ':userId', ':sharedDiaryIds') : 'e.user_id = :userId',
    parameters: { userId, sharedDiaryIds },
    sharedDiaryIds,
  };
}

/**
 * Who reaches an entry through a shared diary (ADR 0026): its writer, and while `sharedDiaries` is on, every active
 * member of the diary it is in, unless it is a sealed time capsule or locked, or its writer and the reader blocked
 * each other. With the flag off, every writer reaches only their own entries again; nothing is lost.
 */
@Injectable()
export class SharedDiaryAccessService {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly featureFlags: FeatureFlagsService,
  ) {}

  /** Whether shared diaries are on. */
  enabled(): Promise<boolean> {
    return this.featureFlags.isEnabled('sharedDiaries');
  }

  /** A SQL condition on the entries `alias` for the reader `reader` (a bound parameter): what they may work on. */
  async entryScope(alias: string, reader: string): Promise<string> {
    return (await this.enabled()) ? entryAccessSql(alias, reader) : `${alias}.user_id = ${reader}`;
  }

  /**
   * A SQL condition on the entries `alias` for the reader `reader`: what they may read, the entries others show in a
   * diary shared with them included (ADR 0027), but not work on.
   */
  async readableScope(alias: string, reader: string): Promise<string> {
    return (await this.enabled()) ? entryReadableSql(alias, reader) : `${alias}.user_id = ${reader}`;
  }

  /** The entry the writer may work on, their own or another member's in a diary shared with them; null otherwise. */
  async findEntry(userId: number, id: number, options: FindEntryOptions = {}): Promise<Entry | null> {
    const scope = await this.entryScope('e', ':userId');
    const qb = (options.manager ?? this.dataSource.manager)
      .getRepository(Entry)
      .createQueryBuilder('e')
      .where('e.id = :id', { id })
      .andWhere(scope, { userId });
    if (options.withDeleted) qb.withDeleted();
    if (options.lock) qb.setLock('pessimistic_write');
    return qb.getOne();
  }

  /**
   * Another member's entry the writer may work on in a diary shared with them (never their own: callers look for
   * that first); null otherwise, and always while shared diaries are off.
   */
  async findMemberEntry(userId: number, id: number, options: FindEntryOptions = {}): Promise<Entry | null> {
    if (!(await this.enabled())) return null;
    const qb = (options.manager ?? this.dataSource.manager)
      .getRepository(Entry)
      .createQueryBuilder('e')
      .where('e.id = :id', { id })
      .andWhere('e.user_id <> :userId')
      .andWhere(sharedEntrySql('e', ':userId'), { userId });
    if (options.withDeleted) qb.withDeleted();
    if (options.lock) qb.setLock('pessimistic_write');
    return qb.getOne();
  }

  /**
   * The diaries shared with the writer: they are an active member, and so is at least one other writer. Their journal
   * views list every member's entries; none while shared diaries are off.
   */
  async sharedDiaryIds(userId: number, ownedOnly = false): Promise<number[]> {
    if (!(await this.enabled())) return [];
    const owned = ownedOnly ? " AND me.role = 'owner'" : '';
    const rows = (await this.dataSource.query(`${sharedDiaryIdsSql('$1')}${owned} ORDER BY me.diary_id`, [userId])) as {
      diary_id: number;
    }[];
    return rows.map((row) => Number(row.diary_id));
  }

  /** Whether the diary is shared with the writer (see `sharedDiaryIds`). */
  async isSharedWith(userId: number, diaryId: number): Promise<boolean> {
    return (await this.sharedDiaryIds(userId)).includes(diaryId);
  }

  /**
   * What a journal-wide read holds for the writer (ADR 0026): their own entries, and the other members' entries they
   * may reach in the diaries shared with them, all of them, or only `diaryId`'s when the read is about one diary.
   * Another member's sealed or locked entry, a blocked writer's and a diary the writer left are never in it.
   */
  async readScope(userId: number, diaryId?: number | null): Promise<EntryReadScope> {
    return entryReadScope(userId, await this.sharedDiaryIds(userId), diaryId);
  }

  /**
   * The diaries the writer owns that are shared: an active co-writer writes in each. Their owner alone makes a book or an
   * export of one whole (ADR 0026, slice 4); none while shared diaries are off.
   */
  async ownedSharedDiaryIds(userId: number): Promise<number[]> {
    return this.sharedDiaryIds(userId, true);
  }

  /**
   * What a book or an export of `diaryId` holds (ADR 0026, slice 4): every member's entries the owner may reach when the
   * writer owns that diary and it is shared, else the writer's own entries only, as for every other book or export
   * (all diaries, a co-writer's copy of a diary shared with them, cloud sync).
   */
  async wholeDiaryScope(userId: number, diaryId?: number | null): Promise<EntryReadScope> {
    return entryReadScope(userId, diaryId ? await this.ownedSharedDiaryIds(userId) : [], diaryId);
  }

  /**
   * The diary as the writer may name it in a book, an export or an import: their own, or one they are an active
   * co-writer of (while shared diaries are on); null otherwise.
   */
  async readableDiary(userId: number, diaryId: number): Promise<{ id: number; userId: number; name: string } | null> {
    const shared = await this.enabled();
    const [row] = (await this.dataSource.query(
      `SELECT d.id, d.user_id, d.name FROM diaries d
        WHERE d.id = $2
          AND (d.user_id = $1
               OR ($3 AND EXISTS (SELECT 1 FROM diary_members m WHERE m.diary_id = d.id AND m.user_id = $1 AND m.status = 'active')))`,
      [userId, diaryId, shared],
    )) as { id: number; user_id: number; name: string }[];
    return row ? { id: Number(row.id), userId: Number(row.user_id), name: row.name } : null;
  }

  /** Whether the writer may put entries in the diary: their own, or one they are an active co-writer of. */
  async canWriteIn(userId: number, diaryId: number): Promise<boolean> {
    const shared = await this.enabled();
    const [row] = (await this.dataSource.query(
      `SELECT EXISTS (SELECT 1 FROM diaries d WHERE d.id = $2 AND d.user_id = $1)
           OR ($3 AND EXISTS (SELECT 1 FROM diary_members m WHERE m.diary_id = $2 AND m.user_id = $1 AND m.status = 'active'))
           AS allowed`,
      [userId, diaryId, shared],
    )) as { allowed: boolean }[];
    return row?.allowed === true;
  }
}
