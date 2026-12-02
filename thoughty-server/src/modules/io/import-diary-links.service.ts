import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { Repository } from 'typeorm';
import type { ParsedEntry } from '@/common/utils';
import { memberDiaryIdsSql } from '@/common/shared-diaries';
import { Diary, ENTRY_EXTRA_DIARY_LIMIT } from '@/database/entities';
import { DiariesService, diaryNameKey, findOrCreateDiaries, type NamedDiaries } from '@/modules/diaries';
import { EntryDiariesService } from '@/modules/entry-diaries';

/** An entry just imported, with its home and the other diaries its file named. */
export interface ImportedEntryLinks {
  readonly entryId: number;
  readonly homeDiaryId: number | null;
  readonly alsoIn: readonly string[];
}

/** What an import did with the other diaries its entries named (ADR 0027). */
export interface ImportedLinksSummary {
  readonly alsoInLinkedCount: number;
  readonly alsoInSkippedCount: number;
  readonly createdDiaries: string[];
}

/**
 * Turns the other diaries a Thoughty file names for each entry (`alsoIn`, ADR 0027) back into links: each name is the
 * importer's diary of that name, their own first, then one shared with them, and a private diary is created for a name
 * none matches, as app imports create diaries for their journals. The rules of ADR 0027 then decide each link.
 */
@Injectable()
export class ImportDiaryLinksService {
  constructor(
    @InjectRepository(Diary)
    private readonly diaryRepository: Repository<Diary>,
    private readonly diariesService: DiariesService,
    private readonly entryDiaries: EntryDiariesService,
  ) {}

  /**
   * The diaries the entries to import name besides their home, created where missing; no more names an entry than it
   * may have other diaries, so a file cannot make diaries no entry goes to.
   */
  async resolve(userId: number, entries: readonly ParsedEntry[]): Promise<NamedDiaries> {
    const names = entries.flatMap((entry) => (entry.alsoIn ?? []).slice(0, ENTRY_EXTRA_DIARY_LIMIT));
    const load = async () =>
      (await this.diaryRepository.query(
        `SELECT id, name FROM diaries WHERE user_id = $1 OR id IN (${memberDiaryIdsSql('$1')}) ORDER BY user_id <> $1, position, id`,
        [userId],
      )) as Pick<Diary, 'id' | 'name'>[];
    return findOrCreateDiaries(userId, names, load, this.diariesService);
  }

  /**
   * Shows each imported entry in the diaries it named, and says how many links were made and skipped; a name past the
   * limit, left unresolved, is skipped too.
   */
  async link(userId: number, imported: readonly ImportedEntryLinks[], named: NamedDiaries): Promise<ImportedLinksSummary> {
    const links = imported.map(({ entryId, homeDiaryId, alsoIn }) => ({
      entryId,
      homeDiaryId,
      diaryIds: alsoIn.map((name) => named.ids.get(diaryNameKey(name))).filter((id): id is number => id !== undefined),
    }));
    const unresolved = imported.reduce((sum, entry, index) => sum + entry.alsoIn.length - links[index]!.diaryIds.length, 0);
    const { linkedCount, skippedCount } = await this.entryDiaries.linkImported(userId, links);
    return { alsoInLinkedCount: linkedCount, alsoInSkippedCount: skippedCount + unresolved, createdDiaries: named.created };
  }
}
