import { BadRequestException } from '@nestjs/common';
import { expectApiError } from '@/common/errors/api-error.test-helpers';
import { featureFlagsWith } from '@/common/feature-flags/feature-flags.test-helpers';
import { BooksService } from './books.service';
import type { BookEntrySourceService } from './book-entry-source.service';

/**
 * A book of a whole shared diary, made by its owner (ADR 0026, slice 4): it names who wrote each entry, in every
 * format and in the writer's language, and no AI weaves or frames it, since other members' entries reach no AI of
 * the owner's.
 */
describe('BooksService for a shared diary', () => {
  const entry = (id: number, userId: number, content: string) => ({
    id, userId, date: '2024-01-10', index: id, tags: [], content, format: 'plain', diaryAiOff: false, diaryAiAsk: false,
  });
  const entries = [entry(1, 1, 'Ana flew the kite'), entry(2, 2, 'Ben mended it'), entry(3, 1, 'Eve packed it')];
  const writers = new Map<number, string | null>([[1, 'ana'], [2, 'ben'], [3, null]]);
  let composer: { isConfigured: jest.Mock; composeBookChapter: jest.Mock; composeChapterFraming: jest.Mock };
  let language = 'en';
  let selection: Record<string, unknown>;

  const service = () => new BooksService(
    { select: jest.fn(async () => selection) } as unknown as BookEntrySourceService,
    { findOne: jest.fn().mockResolvedValue({ id: 1, username: 'ana' }) } as never,
    composer as never,
    { getFileBuffer: jest.fn() } as never,
    { findAll: jest.fn().mockResolvedValue([]) } as never,
    { getConfig: jest.fn(async () => ({ language })) } as never,
    featureFlagsWith(),
  );

  beforeEach(() => {
    language = 'en';
    selection = { entries, writers, source: { kind: 'journal', diaryId: 9 }, defaultTitle: 'Family' };
    composer = {
      isConfigured: jest.fn().mockResolvedValue(true),
      composeBookChapter: jest.fn().mockResolvedValue('Woven'),
      composeChapterFraming: jest.fn().mockResolvedValue({ introduction: 'In', summary: 'Out' }),
    };
  });

  it('names each entry’s writer under its date, a former member whose account is gone in its own words', async () => {
    const markdown = String((await service().export(1, { narrative: false, format: 'md', chapterMode: 'single' })).content);
    expect(markdown).toContain('*Written by ana*');
    expect(markdown).toContain('*Written by ben*');
    expect(markdown).toContain('*Written by a former member*');

    const html = String((await service().export(1, { narrative: false, format: 'html', chapterMode: 'single' })).content);
    expect(html).toContain('<div class="entry-place">Written by ben</div>');

    language = 'fr';
    const french = String((await service().export(1, { narrative: false, format: 'md', chapterMode: 'single' })).content);
    expect(french).toContain('*Écrit par ben*');
    expect(french).toContain('*Écrit par un ancien membre*');
  });

  it('prints the writer beside the place, and nothing more in a book of the writer’s own entries', async () => {
    selection = { entries: [{ ...entries[0], locationName: 'Annecy' }], writers, source: { kind: 'journal' } };
    const markdown = String((await service().export(1, { narrative: false, format: 'md', includeLocation: true })).content);
    expect(markdown).toContain('*Written by ana · Annecy*');

    selection = { entries: [entries[0]], source: { kind: 'journal' } };
    const own = String((await service().export(1, { narrative: false, format: 'md' })).content);
    expect(own).not.toContain('Written by');
  });

  it('refuses the AI narrative and chapter framing of a book holding another member’s entry, and sends nothing', async () => {
    await expectApiError(service().export(1, {}), BadRequestException, 'BOOK_AI_SHARED_ENTRIES');
    await expectApiError(service().export(1, { narrative: false, chapterFraming: true }), BadRequestException, 'BOOK_AI_SHARED_ENTRIES');
    expect(composer.composeBookChapter).not.toHaveBeenCalled();
    expect(composer.composeChapterFraming).not.toHaveBeenCalled();

    // The owner's own entries of it, and those a former member left them, may still be woven
    selection = { ...selection, entries: [entries[0], entries[2]] };
    await expect(service().export(1, { format: 'md' })).resolves.toEqual(expect.objectContaining({ title: 'Family' }));
    expect(composer.composeBookChapter).toHaveBeenCalled();
  });
});
