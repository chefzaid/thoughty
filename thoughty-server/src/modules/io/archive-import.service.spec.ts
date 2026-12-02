import { BadRequestException, InternalServerErrorException, PayloadTooLargeException } from '@nestjs/common';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { appSettingsWith } from '@/common/app-settings/app-settings.test-helpers';
import type { AppLimitValues } from '@/common/app-settings/app-limits';
import { expectApiError } from '@/common/errors/api-error.test-helpers';
import { buildZip } from '@/common/utils/zip.test-helpers';
import type { ParsedEntry } from '@/common/utils';
import { ArchiveImportService } from './archive-import.service';
import { archiveEntry, buildThoughtyArchive, PNG_BYTES } from './archive-import.test-helpers';

const MIB = 1024 * 1024;

function upload(buffer: Buffer): Express.Multer.File {
  return { fieldname: 'file', originalname: 'thoughty.zip', mimetype: 'application/zip', size: buffer.length, buffer } as Express.Multer.File;
}

function createBed(limits: Partial<AppLimitValues> = {}) {
  let nextAttachment = 500;
  const contents = new Map<number, string>();
  const ioService = {
    previewEntries: jest.fn(async (_userId: number, entries: ParsedEntry[]) => ({ entries, totalCount: entries.length, duplicates: [], duplicateCount: 0 })),
    importEntries: jest.fn(async (_userId: number, entries: ParsedEntry[]) => {
      // The second entry of every import is a duplicate left out
      const entryIds = entries.map((entry, position) => (position === 1 ? null : 100 + position));
      entries.forEach((entry, position) => entryIds[position] !== null && contents.set(entryIds[position] as number, entry.content));
      return { success: true, importedCount: 0, skippedCount: 0, totalProcessed: entries.length, alsoInLinkedCount: 0, alsoInSkippedCount: 0, createdDiaries: [], entryIds };
    }),
  };
  const attachmentsService = {
    upload: jest.fn(async (_userId: number, file: Express.Multer.File, _entryId?: number) => {
      if (file.originalname.startsWith('fake')) {
        throw new BadRequestException('Not a video');
      }
      return { id: nextAttachment++, originalFilename: file.originalname };
    }),
  };
  const attachmentRepository = { update: jest.fn() };
  const entryRepository = {
    find: jest.fn(async () => [...contents].map(([id, content]) => ({ id, content }))),
    update: jest.fn(async (where: { id: number }, values: { content: string }) => contents.set(where.id, values.content)),
  };
  const service = new ArchiveImportService(
    entryRepository as never,
    attachmentRepository as never,
    ioService as never,
    attachmentsService as never,
    appSettingsWith({ limits }),
  );
  return { service, ioService, attachmentsService, attachmentRepository, entryRepository, contents };
}

describe('ArchiveImportService', () => {
  const pier = { id: 5, path: 'attachments/2024-03-05-pier.png', name: 'pier.png', mimetype: 'image/png', data: PNG_BYTES };
  const voice = { id: 6, path: 'attachments/2024-03-05-voice.webm', name: 'voice.webm', mimetype: 'audio/webm', transcript: 'Hello there', data: Buffer.from('webm audio') };

  it('previews the entries in the archive’s order, numbered in their day, with the files to attach', async () => {
    const { service, ioService } = createBed();
    const archive = await buildThoughtyArchive([
      { path: 'Travel/2024/2024-03-05 Sea.md', entry: archiveEntry({ title: 'Sea' }), diary: 'Travel', files: [pier] },
      { path: 'Journal/2024/2024-03-05.md', entry: archiveEntry({ content: 'Later that day' }) },
      { path: 'Journal/2024/2024-03-06.md', entry: archiveEntry({ date: '2024-03-06', content: 'Next day' }) },
    ]);

    const preview = await service.preview(1, upload(archive), { diaryId: 4 });

    expect(preview).toMatchObject({ totalCount: 3, fileCount: 1 });
    expect(ioService.previewEntries).toHaveBeenCalledWith(1, expect.any(Array), 4);
    expect(preview.entries.map((entry) => [entry.date, entry.index, entry.title, entry.diaryName])).toEqual([
      ['2024-03-05', 1, 'Sea', 'Travel'],
      ['2024-03-05', 2, undefined, undefined],
      ['2024-03-06', 1, undefined, undefined],
    ]);
  });

  it('attaches each imported entry’s files with their transcripts and points its pictures at them', async () => {
    const { service, ioService, attachmentsService, attachmentRepository, contents } = createBed();
    const archive = await buildThoughtyArchive([
      { path: 'Travel/2024/2024-03-05.md', entry: archiveEntry({ content: 'Pier ![The pier](attachment:5)' }), files: [pier, voice] },
      { path: 'Travel/2024/2024-03-05-b.md', entry: archiveEntry({ content: 'A duplicate' }), files: [{ ...pier, path: 'attachments/dup.png' }] },
    ]);

    const result = await service.import(1, upload(archive), { diaryId: 4, skipDuplicates: true });

    expect(ioService.importEntries).toHaveBeenCalledWith(1, expect.any(Array), { diaryId: 4, skipDuplicates: true, withFiles: true });
    expect(result).toMatchObject({ attachedCount: 2, attachmentsSkippedCount: 0 });
    expect(result).not.toHaveProperty('entryIds');
    expect(attachmentsService.upload.mock.calls.map(([, file, entryId]) => [file.originalname, file.mimetype, file.buffer, entryId])).toEqual([
      ['pier.png', 'image/png', PNG_BYTES, 100],
      ['voice.webm', 'audio/webm', voice.data, 100],
    ]);
    expect(attachmentRepository.update).toHaveBeenCalledWith({ id: 501, userId: 1 }, { transcript: 'Hello there', transcribedAt: expect.any(Date) });
    expect(contents.get(100)).toBe('Pier ![The pier](attachment:500)');
  });

  it('leaves out a file of a type Thoughty does not store, one over the limit in effect, and one the upload refuses', async () => {
    const { service, attachmentsService, contents } = createBed({ uploadFileMb: 1 });
    const archive = await buildThoughtyArchive([
      {
        path: 'D/2024/2024-03-05.md',
        entry: archiveEntry({ content: 'Big ![Big](attachment:8) and odd' }),
        files: [
          { id: 8, path: 'attachments/big.png', name: 'big.png', mimetype: 'image/png', data: Buffer.alloc(MIB + 1) },
          { id: 9, path: 'attachments/run.exe', name: 'run.exe', mimetype: 'application/x-msdownload', data: Buffer.from('MZ') },
          { id: 10, path: 'attachments/fake.mp4', name: 'fake.mp4', mimetype: 'video/mp4', data: Buffer.from('not a video') },
          pier,
        ],
      },
    ]);

    const result = await service.import(1, upload(archive), {});

    expect(result).toMatchObject({ attachedCount: 1, attachmentsSkippedCount: 3 });
    expect(attachmentsService.upload.mock.calls.map(([, file]) => file.originalname)).toEqual(['fake.mp4', 'pier.png']);
    // A picture the text placed whose file was left out keeps its alt text
    expect(contents.get(100)).toBe('Big Big and odd');
  });

  it('stops on a storage failure rather than counting the file as left out', async () => {
    const { service, attachmentsService } = createBed();
    attachmentsService.upload.mockRejectedValueOnce(new InternalServerErrorException('Storage down'));
    const archive = await buildThoughtyArchive([{ path: 'D/2024/2024-03-05.md', entry: archiveEntry(), files: [pier] }]);
    await expect(service.import(1, upload(archive), {})).rejects.toThrow('Storage down');
  });

  it('reads an archive from the temporary file of the upload', async () => {
    const { service } = createBed();
    const folder = await mkdtemp(join(tmpdir(), 'archive-import-'));
    const path = join(folder, 'upload');
    const archive = await buildThoughtyArchive([{ path: 'D/2024/2024-03-05.md', entry: archiveEntry() }]);
    await writeFile(path, archive);
    try {
      const file = { originalname: 'thoughty.zip', size: archive.length, path } as Express.Multer.File;
      await expect(service.preview(1, file, {})).resolves.toMatchObject({ totalCount: 1, fileCount: 0 });
    } finally {
      await rm(folder, { recursive: true });
    }
  });

  it('refuses a missing file, one over the archive limit in effect, and archives it cannot take', async () => {
    const { service, ioService } = createBed({ importArchiveMb: 5 });
    await expectApiError(service.preview(1, undefined, {}), BadRequestException, 'IMPORT_CONTENT_REQUIRED');
    await expectApiError(service.preview(1, { size: 5 * MIB + 1 } as Express.Multer.File, {}), PayloadTooLargeException, 'IMPORT_FILE_TOO_LARGE');
    await expectApiError(service.preview(1, upload(Buffer.from('date,index,content\n')), {}), BadRequestException, 'IMPORT_ARCHIVE_INVALID');
    await expectApiError(service.preview(1, upload(await buildZip([{ name: '../evil.md', data: 'x' }])), {}), BadRequestException, 'IMPORT_ARCHIVE_UNSAFE');
    await expectApiError(service.preview(1, upload(await buildZip([{ name: 'notes/a.md', data: '# Just notes' }, { name: 'a.txt', data: 'x' }])), {}), BadRequestException, 'IMPORT_ARCHIVE_NOT_THOUGHTY');
    await expectApiError(
      service.preview(1, upload(await buildZip(Array.from({ length: 30_001 }, (_, index) => ({ name: `${index}`, data: '' })))), {}),
      PayloadTooLargeException,
      'IMPORT_ARCHIVE_TOO_LARGE',
    );
    await expectApiError(
      service.preview(1, upload(await buildZip([{ name: 'D/2024/huge.md', data: `---\ndate: 2024-01-01\n---\n${'x'.repeat(5 * MIB)}` }])), {}),
      PayloadTooLargeException,
      'IMPORT_ARCHIVE_TOO_LARGE',
    );
    expect(ioService.previewEntries).not.toHaveBeenCalled();
  });

  it('refuses an archive whose entry file is damaged', async () => {
    const { service } = createBed();
    const archive = await buildThoughtyArchive([{ path: 'D/2024/2024-03-05.md', entry: archiveEntry() }]);
    // Break the deflated data of the entry's Markdown file, just after its local header and name
    const name = archive.indexOf(Buffer.from('D/2024/2024-03-05.md'));
    archive.fill(0xff, name + 20, name + 40);
    await expectApiError(service.preview(1, upload(archive), {}), BadRequestException, 'IMPORT_ARCHIVE_INVALID');
  });
});
