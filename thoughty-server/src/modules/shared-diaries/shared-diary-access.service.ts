import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource, EntityManager } from 'typeorm';
import { Entry } from '@/database/entities';
import { FeatureFlagsService } from '@/common/feature-flags';
import { entryAccessSql, sharedEntrySql } from '@/common/shared-diaries';

export interface FindEntryOptions {
  /** Look in the recycle bin too. */
  readonly withDeleted?: boolean;
  /** Lock the row until the transaction ends. */
  readonly lock?: boolean;
  /** Read with this transaction's manager instead of the data source. */
  readonly manager?: EntityManager;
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
   * Whether the diary is shared with the writer: they are an active member and so is at least one other writer.
   * Its journal view then lists every member's entries.
   */
  async isSharedWith(userId: number, diaryId: number): Promise<boolean> {
    if (!(await this.enabled())) return false;
    const [row] = (await this.dataSource.query(
      `SELECT EXISTS (
         SELECT 1 FROM diary_members me
          WHERE me.diary_id = $2 AND me.user_id = $1 AND me.status = 'active'
            AND EXISTS (SELECT 1 FROM diary_members other
                         WHERE other.diary_id = me.diary_id AND other.user_id <> $1 AND other.status = 'active')
       ) AS shared`,
      [userId, diaryId],
    )) as { shared: boolean }[];
    return row?.shared === true;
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
