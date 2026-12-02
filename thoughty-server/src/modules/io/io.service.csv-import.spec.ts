import { BadRequestException } from '@nestjs/common';
import { expectApiError } from '@/common/errors/api-error.test-helpers';
import { generateCsvFile } from '@/common/utils';
import { createIoServiceTestBed, mockDiary } from './io.test-helpers';

describe('IoService CSV import and imports with files', () => {
  async function bed() {
    const created = await createIoServiceTestBed();
    created.settingRepository.find.mockResolvedValue([]);
    created.diaryRepository.findOne.mockResolvedValue(mockDiary);
    created.entryRepository.count.mockResolvedValue(0);
    created.entryRepository.createQueryBuilder().getMany.mockResolvedValue([]);
    let nextId = 70;
    created.entryRepository.save.mockImplementation(async (entry: object) => ({ ...entry, id: nextId++ }));
    return created;
  }

  const csv = generateCsvFile([
    { date: '2024-01-15', index: 1, tags: ['a'], content: 'Starred, "quoted"\nand archived', isFavorite: true, isArchived: true, mood: 5 },
    { date: '2024-01-16', index: 1, tags: [], content: 'Plain ![Pier](attachment:4)', format: 'markdown' },
  ]);

  it('recognizes a Thoughty CSV export by its header and keeps its favourite and archived marks', async () => {
    const { service, entryRepository } = await bed();

    const preview = await service.preview(1, { content: csv });
    expect(preview.entries.map((entry) => [entry.date, entry.isFavorite, entry.isArchived])).toEqual([
      ['2024-01-15', true, true],
      ['2024-01-16', undefined, undefined],
    ]);

    await expect(service.import(1, { content: csv, format: 'csv' })).resolves.toMatchObject({ importedCount: 2, skippedCount: 0 });
    expect(entryRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({ content: 'Starred, "quoted"\nand archived', mood: 5, isFavorite: true, isArchived: true }),
    );
    // A text file carries no attachments: an inline image keeps its alt text
    expect(entryRepository.save).toHaveBeenCalledWith(expect.objectContaining({ content: 'Plain Pier', isFavorite: false, isArchived: false }));
  });

  it('refuses a CSV file that is not Thoughty’s, and a damaged Thoughty CSV file', async () => {
    const { service, entryRepository } = await bed();
    await expectApiError(service.preview(1, { content: 'Date,Amount\n2024-01-01,3', format: 'csv' }), BadRequestException, 'IMPORT_CSV_NOT_THOUGHTY');
    await expectApiError(service.import(1, { content: `${csv}\n2024-01-17,1,,,,,,,plain,1,1,"cut`, format: 'csv' }), BadRequestException, 'IMPORT_CSV_INVALID');
    expect(entryRepository.save).not.toHaveBeenCalled();
  });

  it('reads a text file that is not CSV as before when its format is not given', async () => {
    const { service } = await bed();
    const preview = await service.preview(1, { content: 'Date,Amount\n2024-01-01,3' });
    expect(preview.totalCount).toBe(0);
  });

  it('returns each new entry’s ID in file order, and keeps the pictures an import with files stores next', async () => {
    const { service, entryRepository } = await bed();
    entryRepository.createQueryBuilder().getMany.mockResolvedValue([{ date: '2024-01-15', content: 'Already here' }]);

    const result = await service.importEntries(
      1,
      [
        { date: '2024-01-15', index: 1, tags: [], content: 'Already here', format: 'plain' },
        { date: '2024-01-16', index: 1, tags: [], content: 'Pier ![Pier](attachment:archive-file-0) ![Old](attachment:4)', format: 'markdown' },
      ],
      { withFiles: true },
    );

    expect(result).toMatchObject({ importedCount: 1, skippedCount: 1, totalProcessed: 2, entryIds: [null, 70] });
    expect(entryRepository.save).toHaveBeenCalledWith(expect.objectContaining({ content: 'Pier ![Pier](attachment:archive-file-0) Old' }));
  });
});
