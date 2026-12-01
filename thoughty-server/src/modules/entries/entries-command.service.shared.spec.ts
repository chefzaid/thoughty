import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { expectApiError } from '@/common/errors/api-error.test-helpers';
import { createEntriesCommandTestBed, type EntriesCommandTestBed } from './entries-command.test-helpers';

/** Working on another member's entry in a shared diary (ADR 0026): ana (1) wrote it, ben (2) edits it. */
describe('EntriesCommandService in a shared diary', () => {
  let bed: EntriesCommandTestBed;
  const anaEntry = (fields: Record<string, unknown> = {}) => ({
    id: 30, userId: 1, diaryId: 7, date: '2026-11-20', index: 2, content: 'Lunch', tags: ['family'], format: 'plain',
    visibility: 'public', feelings: [], isFavorite: false, isArchived: false, ...fields,
  });

  beforeEach(() => {
    bed = createEntriesCommandTestBed();
    bed.entryRepository.findOne.mockResolvedValue(null);
    bed.sharedDiaries.findMemberEntry.mockResolvedValue(anaEntry());
    bed.entryRepository.save.mockImplementation(async (saved: unknown) => saved);
    bed.entryRepository.find.mockResolvedValue([]);
  });

  it('lets a member edit the entry, keeping it its writer’s, its audience and visibility, and the editor in its history', async () => {
    bed.sharedDiaries.findMemberEntry.mockResolvedValue(anaEntry({ locationName: 'Home', latitude: null, longitude: null }));
    const result = await bed.service.update(2, 30, { text: 'Lunch with pie', tags: [' family ', 'pie'], date: '2026-11-21', location: null });

    expect(bed.sharedDiaries.findMemberEntry).toHaveBeenCalledWith(2, 30);
    expect(bed.revisionRepository.save).toHaveBeenCalledWith(expect.objectContaining({ entryId: 30, userId: 1, content: 'Lunch', editedBy: 2 }));
    // No AI tagging on another member's behalf, nor their audience, people or pictures touched by the editor
    expect(bed.entryTaggingService.resolveSavedTags).not.toHaveBeenCalled();
    expect(bed.audiences.plan).not.toHaveBeenCalled();
    expect(bed.audiences.apply).not.toHaveBeenCalled();
    expect(bed.inlineImages.check).toHaveBeenCalledWith(1, expect.objectContaining({ entryId: 30 }));
    expect(bed.entryMentions.save).toHaveBeenCalledWith(1, expect.anything());
    expect(bed.entryRepository.count).toHaveBeenCalledWith({ where: { userId: 1, date: '2026-11-21' } });
    // The place it was written stays its writer's, whatever the editor's form sent
    expect(result.entry).toMatchObject({ userId: 1, content: 'Lunch with pie', tags: ['family', 'pie'], visibility: 'public', locationName: 'Home' });
  });

  it('leaves who reads the entry to its writer', async () => {
    await expectApiError(
      bed.service.update(2, 30, { text: 'Lunch', tags: [], date: '2026-11-20', visibility: 'private' }),
      ForbiddenException,
      'SHARED_DIARY_AUTHOR_ONLY',
    );
    await expectApiError(bed.service.updateVisibility(2, 30, 'private'), ForbiddenException, 'SHARED_DIARY_AUTHOR_ONLY');
    expect(bed.revisionRepository.save).not.toHaveBeenCalled();
    // Sending the visibility it has is no change
    await expect(bed.service.update(2, 30, { text: 'Lunch', tags: [], date: '2026-11-20', visibility: 'public' })).resolves.toMatchObject({ success: true });
  });

  it('lets a member favorite, archive and delete the entry, closing the gap in its writer’s day', async () => {
    await expect(bed.service.toggleFavorite(2, 30, true)).resolves.toMatchObject({ entry: { isFavorite: true } });
    await expect(bed.service.toggleArchived(2, 30, true)).resolves.toMatchObject({ entry: { isArchived: true } });
    await expect(bed.service.delete(2, 30)).resolves.toEqual({ success: true });
    expect(bed.entryRepository.softDelete).toHaveBeenCalledWith({ id: 30, userId: 1 });
    expect(bed.entryRepository.find).toHaveBeenCalledWith({ where: { userId: 1, date: '2026-11-20' }, order: { index: 'ASC' } });
  });

  it('answers as missing an entry no diary shares with the writer', async () => {
    bed.sharedDiaries.findMemberEntry.mockResolvedValue(null);
    await expectApiError(bed.service.update(3, 30, { text: 'x', tags: [], date: '2026-11-20' }), NotFoundException, 'ENTRY_NOT_FOUND');
    await expectApiError(bed.service.delete(3, 30), NotFoundException, 'ENTRY_NOT_FOUND');
    await expectApiError(bed.service.toggleFavorite(3, 30, true), NotFoundException, 'ENTRY_NOT_FOUND');
  });

  it('writes and moves entries into a diary shared with the writer', async () => {
    bed.sharedDiaries.canWriteIn.mockResolvedValue(true);
    bed.entryRepository.count.mockResolvedValue(0);
    bed.entryRepository.save.mockResolvedValue({ id: 40 });

    await expect(bed.service.create(2, { text: 'Kite day', tags: [], diaryId: 7 })).resolves.toEqual({ success: true, entryId: 40 });
    expect(bed.sharedDiaries.canWriteIn).toHaveBeenCalledWith(2, 7);
    expect(bed.entryRepository.save).toHaveBeenCalledWith(expect.objectContaining({ userId: 2, diaryId: 7 }));

    bed.entryRepository.find.mockResolvedValue([anaEntry({ id: 41, userId: 2 })]);
    await expect(bed.service.bulkOperation(2, { ids: [41], action: 'move', diaryId: 7 })).resolves.toEqual({ success: true, affectedCount: 1 });
    expect(bed.entryRepository.update).toHaveBeenCalledWith(expect.objectContaining({ userId: 2 }), { diaryId: 7 });
  });
});
