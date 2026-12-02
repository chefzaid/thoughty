import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { In, type DataSource, type EntityManager } from 'typeorm';
import { apiError } from '@/common/errors';
import { assertEntryUnlocked, isEntryWithheld } from '@/common/content-lock';
import { diaryIsSharedSql } from '@/common/shared-diaries';
import { Entry, ENTRY_EXTRA_DIARY_LIMIT } from '@/database/entities';
import { SharedDiaryAccessService } from '@/modules/shared-diaries/shared-diary-access.service';
import type { BulkEntryDiariesDto, BulkEntryDiariesResponseDto } from './dto';

/** A diary an entry may be shown in, with what decides whether it may (ADR 0027). */
interface ShowTarget {
  readonly id: number;
  readonly locked: boolean;
  readonly memoir: boolean;
  readonly shared: boolean;
}

/** What of an entry decides where it may be shown: its home and its lock and seal. */
export type ShownEntry = Pick<Entry, 'diaryId' | 'diaryLocked' | 'isLocked' | 'sealedUntil'>;

/** Why an entry may not be shown in the diary, or null when it may: the rules of ADR 0027. */
function refusalFor(entry: ShownEntry, target: ShowTarget, memoirHome: boolean): 'ENTRY_DIARIES_LOCKED' | 'ENTRY_DIARIES_MEMOIR' | null {
  if (target.memoir || memoirHome) return 'ENTRY_DIARIES_MEMOIR';
  // A locked diary keeps to itself; a locked or sealed entry never reaches a shared diary's members
  if (target.locked || entry.diaryLocked) return 'ENTRY_DIARIES_LOCKED';
  if (target.shared && (entry.isLocked || entry.sealedUntil)) return 'ENTRY_DIARIES_LOCKED';
  return null;
}

/** An imported entry and the other diaries its file named, as the importer's diaries (its home may be among them). */
export interface ImportedEntryDiaries {
  readonly entryId: number;
  readonly homeDiaryId: number | null;
  readonly diaryIds: readonly number[];
}

/** The distinct diaries asked for, without the entry's home. */
function wantedBesides(home: number | null, diaryIds: readonly number[]): number[] {
  return [...new Set(diaryIds)].filter((id) => id !== home).sort((a, b) => a - b);
}

/**
 * The other diaries an entry is shown in, besides its home (ADR 0027). Only the entry's author chooses them, among
 * the diaries they may write in; the home's settings apply wherever it shows.
 */
@Injectable()
export class EntryDiariesService {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly sharedDiaries: SharedDiaryAccessService,
  ) {}

  /** Shows the writer's entry in exactly these other diaries (its home left out), and answers them. */
  async set(userId: number, entryId: number, diaryIds: readonly number[]): Promise<number[]> {
    const entry = await this.findAuthored(userId, entryId);
    assertEntryUnlocked(entry);
    const wanted = wantedBesides(entry.diaryId, diaryIds);
    if (wanted.length > ENTRY_EXTRA_DIARY_LIMIT) {
      throw apiError(BadRequestException, 'ENTRY_DIARIES_LIMIT');
    }
    return this.dataSource.transaction(async (manager) => {
      const current = await this.linkedTo(manager, entry.id, true);
      const added = wanted.filter((id) => !current.includes(id));
      await this.assertMayShow(userId, entry, added, manager);
      await manager.query('DELETE FROM entry_diaries WHERE entry_id = $1 AND NOT (diary_id = ANY($2::int[]))', [entry.id, wanted]);
      await this.insertLinks(manager, entry.id, added);
      return wanted;
    });
  }

  /**
   * The other diaries a new entry homed in `homeDiaryId` may be shown in, checked before it is written (refusing as
   * `set` does); `addToNewEntry` then shows it there.
   */
  async checkForNewEntry(userId: number, homeDiaryId: number | null, sealed: boolean, diaryIds: readonly number[] | undefined): Promise<number[]> {
    const wanted = wantedBesides(homeDiaryId, diaryIds ?? []);
    if (wanted.length === 0) return wanted;
    if (wanted.length > ENTRY_EXTRA_DIARY_LIMIT) {
      throw apiError(BadRequestException, 'ENTRY_DIARIES_LIMIT');
    }
    const [home] = (await this.dataSource.query('SELECT is_locked FROM diaries WHERE id = $1', [homeDiaryId])) as { is_locked: boolean }[];
    const entry: ShownEntry = { diaryId: homeDiaryId, diaryLocked: home?.is_locked === true, isLocked: false, sealedUntil: sealed ? new Date() : null };
    await this.assertMayShow(userId, entry, wanted, this.dataSource.manager);
    return wanted;
  }

  async addToNewEntry(entryId: number, diaryIds: readonly number[]): Promise<void> {
    await this.insertLinks(this.dataSource.manager, entryId, diaryIds);
  }

  /**
   * Shows many of the writer's entries in one more diary, or takes them out of it. The diary must be one they may
   * show entries in; an entry that may not go there (homed there, locked, sealed for a shared diary, the memoir's,
   * or already in as many diaries as it may be) is left as it is and counted as skipped.
   */
  async bulk(userId: number, dto: BulkEntryDiariesDto): Promise<BulkEntryDiariesResponseDto> {
    const entries = await this.dataSource.getRepository(Entry).find({ where: { userId, id: In(dto.ids) } });
    if (entries.length === 0) {
      throw apiError(NotFoundException, 'ENTRIES_NOT_FOUND');
    }
    const ids = entries.map((entry) => entry.id);
    if (dto.action === 'remove') {
      const [, removed] = (await this.dataSource.query(
        'DELETE FROM entry_diaries WHERE diary_id = $1 AND entry_id = ANY($2::int[])',
        [dto.diaryId, ids],
      )) as [unknown, number];
      return { success: true, affectedCount: removed, skippedCount: entries.length - removed };
    }

    const [target] = await this.targets(userId, [dto.diaryId], this.dataSource.manager);
    if (target.memoir) throw apiError(ConflictException, 'ENTRY_DIARIES_MEMOIR');
    if (target.locked) throw apiError(ConflictException, 'ENTRY_DIARIES_LOCKED');
    const [memoirHomes, counts] = await Promise.all([
      this.memoirDiaryIds(userId),
      this.linkCounts(ids, dto.diaryId),
    ]);
    const eligible = entries.filter((entry) =>
      entry.diaryId !== dto.diaryId &&
      !isEntryWithheld(entry) &&
      (counts.get(entry.id)?.count ?? 0) < ENTRY_EXTRA_DIARY_LIMIT &&
      !counts.get(entry.id)?.already &&
      refusalFor(entry, target, entry.diaryId !== null && memoirHomes.has(entry.diaryId)) === null);
    await this.insertLinks(this.dataSource.manager, dto.diaryId, eligible.map((entry) => entry.id), true);
    return { success: true, affectedCount: eligible.length, skippedCount: entries.length - eligible.length };
  }

  /**
   * Shows each imported entry in the other diaries its file named (ADR 0027). A link the rules refuse (to its own home,
   * a diary the writer may not write in, a locked diary or from a locked home, the memoir's diary or from it, or past
   * the limit of other diaries) is left out and counted as skipped; an imported entry is never locked or sealed.
   */
  async linkImported(userId: number, imported: readonly ImportedEntryDiaries[]): Promise<{ linkedCount: number; skippedCount: number }> {
    const named = imported.filter((entry) => entry.diaryIds.length > 0);
    if (named.length === 0) return { linkedCount: 0, skippedCount: 0 };
    const diaryIds = [...new Set(named.flatMap((entry) => (entry.homeDiaryId === null ? entry.diaryIds : [entry.homeDiaryId, ...entry.diaryIds])))];
    const [targets, memoirHomes] = await Promise.all([this.writableTargets(userId, diaryIds, this.dataSource.manager), this.memoirDiaryIds(userId)]);
    const byId = new Map(targets.map((target) => [target.id, target]));
    const entryIds: number[] = [];
    const linkedIds: number[] = [];
    let skippedCount = 0;
    for (const { entryId, homeDiaryId, diaryIds: wanted } of named) {
      const entry: ShownEntry = { diaryId: homeDiaryId, diaryLocked: homeDiaryId !== null && byId.get(homeDiaryId)?.locked === true, isLocked: false, sealedUntil: null };
      const memoirHome = homeDiaryId !== null && memoirHomes.has(homeDiaryId);
      let shown = 0;
      for (const diaryId of new Set(wanted)) {
        const target = byId.get(diaryId);
        if (diaryId === homeDiaryId || !target || refusalFor(entry, target, memoirHome) !== null || shown >= ENTRY_EXTRA_DIARY_LIMIT) {
          skippedCount++;
          continue;
        }
        entryIds.push(entryId);
        linkedIds.push(diaryId);
        shown++;
      }
    }
    if (entryIds.length > 0) {
      await this.dataSource.query(
        'INSERT INTO entry_diaries (entry_id, diary_id) SELECT * FROM unnest($1::int[], $2::int[]) ON CONFLICT DO NOTHING',
        [entryIds, linkedIds],
      );
    }
    return { linkedCount: entryIds.length, skippedCount };
  }

  /** The writer's own entry; another member's answers that only its writer may, any other as missing. */
  private async findAuthored(userId: number, entryId: number): Promise<Entry> {
    const entry = await this.dataSource.getRepository(Entry).findOne({ where: { id: entryId, userId } });
    if (entry) return entry;
    if (await this.sharedDiaries.findMemberEntry(userId, entryId)) {
      throw apiError(ForbiddenException, 'SHARED_DIARY_AUTHOR_ONLY');
    }
    throw apiError(NotFoundException, 'ENTRY_NOT_FOUND');
  }

  /** Refuses showing the entry in any of `diaryIds` it may not be shown in (ADR 0027). */
  private async assertMayShow(userId: number, entry: ShownEntry, diaryIds: readonly number[], manager: EntityManager): Promise<void> {
    if (diaryIds.length === 0) return;
    const [targets, memoirHomes] = await Promise.all([this.targets(userId, diaryIds, manager), this.memoirDiaryIds(userId)]);
    const memoirHome = entry.diaryId !== null && memoirHomes.has(entry.diaryId);
    for (const target of targets) {
      const refusal = refusalFor(entry, target, memoirHome);
      if (refusal) throw apiError(ConflictException, refusal);
    }
  }

  /** The diaries, each one the writer may write in (their own, or shared with them); `404 DIARY_NOT_FOUND` otherwise. */
  private async targets(userId: number, diaryIds: readonly number[], manager: EntityManager): Promise<ShowTarget[]> {
    const targets = await this.writableTargets(userId, diaryIds, manager);
    if (targets.length !== new Set(diaryIds).size) {
      throw apiError(NotFoundException, 'DIARY_NOT_FOUND');
    }
    return targets;
  }

  /** Those of the diaries the writer may write in: their own, or shared with them while sharing is on. */
  private async writableTargets(userId: number, diaryIds: readonly number[], manager: EntityManager): Promise<ShowTarget[]> {
    const shared = await this.sharedDiaries.enabled();
    const rows = (await manager.query(
      `SELECT d.id, d.is_locked AS locked,
              EXISTS (SELECT 1 FROM memoir_programs mp WHERE mp.diary_id = d.id) AS memoir,
              ${diaryIsSharedSql('d.id')} AS shared
         FROM diaries d
        WHERE d.id = ANY($2::int[])
          AND (d.user_id = $1
               OR ($3 AND EXISTS (SELECT 1 FROM diary_members m WHERE m.diary_id = d.id AND m.user_id = $1 AND m.status = 'active')))`,
      [userId, diaryIds, shared],
    )) as { id: number; locked: boolean; memoir: boolean; shared: boolean }[];
    return rows.map((row) => ({ id: Number(row.id), locked: row.locked, memoir: row.memoir, shared: row.shared }));
  }

  /** The diary of the writer's memoir, if any: it neither takes nor lends entries. */
  private async memoirDiaryIds(userId: number): Promise<Set<number>> {
    const rows = (await this.dataSource.query(
      'SELECT diary_id FROM memoir_programs WHERE user_id = $1 AND diary_id IS NOT NULL',
      [userId],
    )) as { diary_id: number }[];
    return new Set(rows.map((row) => Number(row.diary_id)));
  }

  /** For each entry, how many other diaries it is shown in, and whether `diaryId` is one. */
  private async linkCounts(entryIds: readonly number[], diaryId: number): Promise<Map<number, { count: number; already: boolean }>> {
    const rows = (await this.dataSource.query(
      `SELECT entry_id, COUNT(*)::int AS count, BOOL_OR(diary_id = $2) AS already
         FROM entry_diaries WHERE entry_id = ANY($1::int[]) GROUP BY entry_id`,
      [entryIds, diaryId],
    )) as { entry_id: number; count: number; already: boolean }[];
    return new Map(rows.map((row) => [Number(row.entry_id), { count: Number(row.count), already: row.already }]));
  }

  private async linkedTo(manager: EntityManager, entryId: number, lock = false): Promise<number[]> {
    const rows = (await manager.query(
      `SELECT diary_id FROM entry_diaries WHERE entry_id = $1 ORDER BY diary_id${lock ? ' FOR UPDATE' : ''}`,
      [entryId],
    )) as { diary_id: number }[];
    return rows.map((row) => Number(row.diary_id));
  }

  /**
   * Shows the entry `id` in each of `others` (or, `byDiary`, the entries `others` in the diary `id`); a link already
   * there, or to an entry's home, is left as it is.
   */
  private async insertLinks(manager: EntityManager, id: number, others: readonly number[], byDiary = false): Promise<void> {
    if (others.length === 0) return;
    const columns = byDiary ? 'x, $1::int' : '$1::int, x';
    await manager.query(
      `INSERT INTO entry_diaries (entry_id, diary_id) SELECT ${columns} FROM unnest($2::int[]) AS x ON CONFLICT DO NOTHING`,
      [id, others],
    );
  }
}
