import { BadRequestException, Injectable, Logger, PayloadTooLargeException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { open } from 'node:fs/promises';
import { In, Repository } from 'typeorm';
import { AppSettingsService } from '@/common/app-settings';
import { MEBIBYTE, type AppLimitValues } from '@/common/app-settings/app-limits';
import { apiError } from '@/common/errors';
import { Attachment, Entry } from '@/database/entities';
import { archiveFilePosition, bufferZipSource, fileZipSource, replaceInlineImages, type ArchiveImportFile, type ZipSource } from '@/common/utils';
import { ALLOWED_MIMETYPES, AttachmentsService, uploadLimitFor } from '@/modules/attachments';
import { IoService } from './io.service';
import { readThoughtyArchive, unpackArchiveFile, type ThoughtyArchive } from './archive-import-reader';
import type { ArchiveImportDto, ArchiveImportResponseDto, ArchivePreviewDto, ArchivePreviewResponseDto } from './dto';

interface AttachOutcome {
  attachedCount: number;
  attachmentsSkippedCount: number;
}

/**
 * Imports a Thoughty Markdown archive (the `.zip` the export makes): its entries through the same preview, duplicate
 * check, diaries and links as a file import (`IoService`), then each entry's files, attached again within the upload
 * limits in effect and the attachment types, with their transcripts, and its inline pictures pointing at them.
 */
@Injectable()
export class ArchiveImportService {
  private readonly logger = new Logger(ArchiveImportService.name);

  constructor(
    @InjectRepository(Entry)
    private readonly entryRepository: Repository<Entry>,
    @InjectRepository(Attachment)
    private readonly attachmentRepository: Repository<Attachment>,
    private readonly ioService: IoService,
    private readonly attachmentsService: AttachmentsService,
    private readonly appSettings: AppSettingsService,
  ) {}

  async preview(userId: number, file: Express.Multer.File | undefined, dto: ArchivePreviewDto): Promise<ArchivePreviewResponseDto> {
    const archive = await this.withArchive(file, (source) => readThoughtyArchive(source));
    const entries = archive.entries.map(({ entry }) => entry);
    return {
      ...(await this.ioService.previewEntries(userId, entries, dto.diaryId)),
      fileCount: archive.entries.reduce((sum, entry) => sum + entry.files.length, 0),
    };
  }

  async import(userId: number, file: Express.Multer.File | undefined, dto: ArchiveImportDto): Promise<ArchiveImportResponseDto> {
    return this.withArchive(file, async (source) => {
      const archive = await readThoughtyArchive(source);
      const { entryIds, ...result } = await this.ioService.importEntries(
        userId,
        archive.entries.map(({ entry }) => entry),
        { diaryId: dto.diaryId, skipDuplicates: dto.skipDuplicates, withFiles: true },
      );
      return { ...result, ...(await this.attachFiles(userId, source, archive, entryIds)) };
    });
  }

  /** Opens the uploaded archive, within the size limit in effect (Admin › Limits), for `read`. */
  private async withArchive<T>(file: Express.Multer.File | undefined, read: (source: ZipSource) => Promise<T>): Promise<T> {
    if (!file?.size) {
      throw apiError(BadRequestException, 'IMPORT_CONTENT_REQUIRED');
    }
    const maxMb = await this.appSettings.limit('importArchiveMb');
    if (file.size > maxMb * MEBIBYTE) {
      throw apiError(PayloadTooLargeException, 'IMPORT_FILE_TOO_LARGE', `File too large. Maximum size is ${maxMb}MB`);
    }
    if (file.buffer) {
      return read(bufferZipSource(file.buffer));
    }
    const handle = await open(file.path, 'r');
    try {
      return await read(await fileZipSource(handle));
    } finally {
      await handle.close();
    }
  }

  /** Attaches each imported entry's files in the archive's order, then points its inline pictures at them. */
  private async attachFiles(
    userId: number,
    source: ZipSource,
    archive: ThoughtyArchive,
    entryIds: readonly (number | null)[],
  ): Promise<AttachOutcome> {
    const limits = await this.appSettings.limits();
    const outcome: AttachOutcome = { attachedCount: 0, attachmentsSkippedCount: 0 };
    const placed = new Map<number, Map<number, number>>();

    for (const [position, { files }] of archive.entries.entries()) {
      const entryId = entryIds[position];
      if (entryId === null || entryId === undefined) {
        continue;
      }
      const stored = new Map<number, number>();
      for (const [filePosition, file] of files.entries()) {
        const attachmentId = await this.attachFile(userId, entryId, source, archive, file, limits);
        if (attachmentId === null) {
          outcome.attachmentsSkippedCount++;
        } else {
          outcome.attachedCount++;
          stored.set(filePosition, attachmentId);
        }
      }
      placed.set(entryId, stored);
    }

    await this.placeInlineImages(userId, placed);
    return outcome;
  }

  /**
   * Stores one file on its entry, as an upload would be stored (type allowlist, size limit in effect, a video checked
   * by its bytes), with its transcript; null for a file left out. The size is checked by what the archive declares
   * before the file is unpacked.
   */
  private async attachFile(
    userId: number,
    entryId: number,
    source: ZipSource,
    archive: ThoughtyArchive,
    file: ArchiveImportFile,
    limits: AppLimitValues,
  ): Promise<number | null> {
    const zipEntry = archive.files.get(file.path);
    const mimetype = file.mimetype;
    if (!zipEntry || !mimetype || !ALLOWED_MIMETYPES.includes(mimetype) || zipEntry.size > uploadLimitFor(mimetype, limits)) {
      return null;
    }
    const buffer = await unpackArchiveFile(source, zipEntry);
    const upload = { fieldname: 'file', originalname: file.name, encoding: '7bit', mimetype, size: buffer.length, buffer } as Express.Multer.File;
    let attachment: Attachment;
    try {
      attachment = await this.attachmentsService.upload(userId, upload, entryId);
    } catch (error) {
      if (error instanceof BadRequestException) {
        this.logger.warn(`Leaving ${file.path} out of an archive import: ${error.message}`);
        return null;
      }
      throw error;
    }
    if (file.transcript) {
      await this.attachmentRepository.update({ id: attachment.id, userId }, { transcript: file.transcript, transcribedAt: new Date() });
    }
    return attachment.id;
  }

  /** Each imported entry's pictures, placed by file, now point at their attachments; one left out keeps its alt text. */
  private async placeInlineImages(userId: number, placed: ReadonlyMap<number, ReadonlyMap<number, number>>): Promise<void> {
    if (placed.size === 0) {
      return;
    }
    const entries = await this.entryRepository.find({ select: { id: true, content: true }, where: { userId, id: In([...placed.keys()]) } });
    for (const entry of entries) {
      const stored = placed.get(entry.id) as ReadonlyMap<number, number>;
      const content = replaceInlineImages(entry.content, (reference) => {
        const filePosition = archiveFilePosition(reference.fileName);
        if (filePosition === null) {
          return reference.raw;
        }
        const attachmentId = stored.get(filePosition);
        return attachmentId === undefined ? reference.alt : `![${reference.alt}](attachment:${attachmentId})`;
      });
      if (content !== entry.content) {
        await this.entryRepository.update({ id: entry.id, userId }, { content });
      }
    }
  }
}
