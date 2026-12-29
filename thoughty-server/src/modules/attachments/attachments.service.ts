import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
  OnModuleInit,
  Optional,
} from '@nestjs/common';
import { AppSettingsService } from '@/common/app-settings';
import { apiError } from '@/common/errors';
import { FeatureFlagsService } from '@/common/feature-flags';
import { sharedEntrySql, sharedReadableEntrySql } from '@/common/shared-diaries';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Attachment, Entry } from '@/database/entities';
import { assertEntryNotSealed } from '@/modules/time-capsules/time-capsule.guard';
import { randomUUID } from 'node:crypto';
import { extname } from 'node:path';
import { open } from 'node:fs/promises';
import type { Readable } from 'node:stream';
import type { ByteRange } from '@/common/utils';
import {
  ALLOWED_MIMETYPES,
  VIDEO_SIGNATURE_BYTES,
  describeStoredFile,
  type StoredAttachmentFile,
  detectVideoType,
  isVideoMimetype,
  storedKeysOf,
  uploadLimitFor,
} from './attachment-media';
import { assertEntryUnlocked } from '@/common/content-lock';
import { SharedDiaryAccessService } from '@/modules/shared-diaries/shared-diary-access.service';
import { AttachmentStorage, type OpenedAttachmentFile } from './attachment-storage';

/** A stored file its owner may read: an attachment's file or a video's poster frame. */
export type OwnedAttachmentFile = StoredAttachmentFile;
export type { OpenedAttachmentFile };

/** The first bytes of an upload, from memory or from the temporary file the upload route writes. */
async function readHead(file: Express.Multer.File, bytes: number): Promise<Buffer> {
  if (file.buffer) {
    return file.buffer.subarray(0, bytes);
  }
  const handle = await open(file.path, 'r');
  try {
    const head = Buffer.alloc(bytes);
    const { bytesRead } = await handle.read(head, 0, bytes, 0);
    return head.subarray(0, bytesRead);
  } finally {
    await handle.close();
  }
}

@Injectable()
export class AttachmentsService implements OnModuleInit {
  private readonly logger = new Logger(AttachmentsService.name);
  private readonly storage: AttachmentStorage;

  constructor(
    @InjectRepository(Attachment)
    private readonly attachmentRepository: Repository<Attachment>,
    @InjectRepository(Entry)
    private readonly entryRepository: Repository<Entry>,
    private readonly appSettings: AppSettingsService,
    @Optional() private readonly featureFlags?: FeatureFlagsService,
    @Optional() private readonly sharedDiaries?: SharedDiaryAccessService,
  ) {
    this.storage = new AttachmentStorage(this.logger);
  }

  async onModuleInit() {
    await this.storage.ensureBucket();
  }

  /**
   * Rejects a missing file, a type outside the allowlist, or a file over its type's size limit in effect (Admin ›
   * Limits: `uploadVideoMb` for videos, `uploadFileMb` otherwise; 50 MB and 5 MB by default).
   */
  async assertUploadable(file: Express.Multer.File | undefined): Promise<Express.Multer.File> {
    if (!file) {
      throw apiError(BadRequestException, 'ATTACHMENT_FILE_MISSING');
    }

    if (!ALLOWED_MIMETYPES.includes(file.mimetype)) {
      throw apiError(
        BadRequestException,
        'ATTACHMENT_TYPE_NOT_ALLOWED',
        `File type ${file.mimetype} is not allowed. Allowed types: ${ALLOWED_MIMETYPES.join(', ')}`,
      );
    }

    const maxSize = uploadLimitFor(file.mimetype, await this.appSettings.limits());
    if (file.size > maxSize) {
      throw apiError(
        BadRequestException,
        'ATTACHMENT_TOO_LARGE',
        `File size exceeds maximum of ${maxSize / 1024 / 1024}MB`,
      );
    }
    return file;
  }

  /**
   * The type to store: a video's comes from its bytes (an MP4, QuickTime or WebM signature), never
   * from the type the browser declared, and a file that claims to be a video without being one is refused.
   */
  private async storedTypeOf(file: Express.Multer.File): Promise<string> {
    if (!isVideoMimetype(file.mimetype)) {
      return file.mimetype;
    }
    const detected = detectVideoType(await readHead(file, VIDEO_SIGNATURE_BYTES));
    if (!detected) {
      throw apiError(BadRequestException, 'ATTACHMENT_CONTENT_MISMATCH');
    }
    return detected;
  }

  /** Stores a file from memory, or streams it from the temporary file of a disk upload. */
  putObject(key: string, file: Express.Multer.File, contentType: string): Promise<void> {
    return this.storage.putObject(key, file, contentType);
  }

  /**
   * An entry the writer may add files to and take them off: their own, or another member's in a diary shared with
   * them (ADR 0026, where every co-writer edits everything). Null otherwise.
   */
  private async findWorkableEntry(userId: number, entryId: number): Promise<Entry | null> {
    return (
      (await this.entryRepository.findOne({ where: { id: entryId, userId } })) ??
      (await this.sharedDiaries?.findMemberEntry(userId, entryId)) ??
      null
    );
  }

  /** Resolves a target entry the writer may attach files to, ensuring it exists, is not sealed, and is unlocked. */
  private async requireLinkableEntry(userId: number, entryId: number): Promise<Entry> {
    const entry = await this.findWorkableEntry(userId, entryId);
    if (!entry) {
      throw apiError(NotFoundException, 'ENTRY_NOT_FOUND');
    }
    assertEntryNotSealed(entry);
    assertEntryUnlocked(entry);
    return entry;
  }

  /**
   * Stores a file, on an entry when `entryId` is given. A file added to another member's entry is that entry's, as
   * its text is: it belongs to the entry's writer (`user_id`), counts as theirs, and goes wherever the entry goes.
   */
  async upload(userId: number, file: Express.Multer.File | undefined, entryId?: number): Promise<Attachment> {
    file = await this.assertUploadable(file);
    const mimetype = await this.storedTypeOf(file);

    const ownerId = entryId ? (await this.requireLinkableEntry(userId, entryId)).userId : userId;

    const rawExt = extname(file.originalname).toLowerCase();
    const ext = /^\.[a-z0-9]{1,10}$/.test(rawExt) ? rawExt : '';
    const storedFilename = `${randomUUID()}${ext}`;

    await this.putObject(storedFilename, file, mimetype);

    const attachment = this.attachmentRepository.create({
      userId: ownerId,
      entryId: entryId || null,
      originalFilename: file.originalname,
      storedFilename,
      mimetype,
      size: file.size,
    });

    return this.attachmentRepository.save(attachment);
  }

  async linkToEntry(userId: number, attachmentId: number, entryId: number): Promise<Attachment> {
    const attachment = await this.attachmentRepository.findOne({
      where: { id: attachmentId, userId },
      relations: { entry: true },
    });
    if (!attachment) {
      throw apiError(NotFoundException, 'ATTACHMENT_NOT_FOUND');
    }
    if (attachment.entry) {
      assertEntryNotSealed(attachment.entry);
      assertEntryUnlocked(attachment.entry);
    }

    const entry = await this.requireLinkableEntry(userId, entryId);
    // On another member's entry the file becomes that entry's writer's, as one uploaded there does
    attachment.entryId = entryId;
    attachment.userId = entry.userId;
    return this.attachmentRepository.save(attachment);
  }

  async linkMultipleToEntry(
    userId: number,
    attachmentIds: number[],
    entryId: number,
  ): Promise<void> {
    const uniqueIds = [...new Set(attachmentIds)];
    if (uniqueIds.length === 0) return;

    const attachments = await this.attachmentRepository.find({
      where: { id: In(uniqueIds), userId },
      relations: { entry: true },
    });
    if (attachments.length !== uniqueIds.length) {
      throw apiError(NotFoundException, 'ATTACHMENT_NOT_FOUND');
    }
    for (const attachment of attachments) {
      if (attachment.entry) {
        assertEntryNotSealed(attachment.entry);
        assertEntryUnlocked(attachment.entry);
      }
    }

    const entry = await this.requireLinkableEntry(userId, entryId);
    for (const attachment of attachments) {
      attachment.entryId = entryId;
      attachment.userId = entry.userId;
    }
    await this.attachmentRepository.save(attachments);
  }

  getFileStream(storedFilename: string): Promise<{ stream: Readable; contentType: string }> {
    return this.storage.getFileStream(storedFilename);
  }

  /**
   * A stored file for the user who owns its attachment: the attachment's own file, or the poster
   * frame of their video. Attachments are never shown in the public feed, so nobody else may read
   * them here (a private share link serves its one entry's files on a route of its own); a key that is not the caller's answers as missing, as does a file of a sealed time capsule
   * until the capsule opens, and one of a locked entry is refused (423) unless the request is unlocked. The type comes from the attachment row (limited to the upload
   * allowlist), not from storage; a poster frame is always a JPEG.
   */
  async findOwnedFile(userId: number, key: string): Promise<OwnedAttachmentFile> {
    const attachment =
      (await this.attachmentRepository.findOne({
        where: [
          { storedFilename: key, userId },
          { posterFilename: key, userId },
        ],
        relations: { entry: true },
        withDeleted: true,
      })) ?? (await this.findMemberFile(userId, key));
    if (!attachment || attachment.entry?.sealedUntil) {
      throw apiError(NotFoundException, 'ATTACHMENT_FILE_NOT_FOUND');
    }
    if (attachment.entry) {
      assertEntryUnlocked(attachment.entry);
    }
    return describeStoredFile(attachment, key);
  }

  /**
   * A file of another member's entry in a diary shared with the writer (ADR 0026), while shared diaries are on: the
   * members read each other's entries with their pictures and recordings, never a sealed or locked one's; and those
   * of an entry its writer shows in such a diary (ADR 0027), which the members read too.
   */
  private async findMemberFile(userId: number, key: string): Promise<Attachment | null> {
    if (!this.featureFlags || !(await this.featureFlags.isEnabled('sharedDiaries'))) {
      return null;
    }
    return this.attachmentRepository
      .createQueryBuilder('a')
      .withDeleted()
      .innerJoinAndSelect('a.entry', 'e')
      .where('(a.stored_filename = :key OR a.poster_filename = :key)', { key })
      .andWhere('e.user_id <> :userId')
      .andWhere(sharedReadableEntrySql('e', ':userId'), { userId })
      .getOne();
  }

  /** Opens a stored file, or only the bytes of `range`, as a video player asks for when it seeks. */
  openFile(key: string, range?: ByteRange): Promise<OpenedAttachmentFile> {
    return this.storage.openFile(key, range);
  }

  /** One of the writer's attachments, to work on; one of a sealed time capsule is refused until the capsule opens, one of a locked entry until the request is unlocked. */
  async getOwnedAttachment(userId: number, attachmentId: number): Promise<Attachment> {
    const attachment = await this.attachmentRepository.findOne({
      where: { id: attachmentId, userId },
      relations: { entry: true },
      withDeleted: true,
    });
    if (!attachment) {
      throw apiError(NotFoundException, 'ATTACHMENT_NOT_FOUND');
    }
    if (attachment.entry) {
      assertEntryNotSealed(attachment.entry);
      assertEntryUnlocked(attachment.entry);
    }
    return attachment;
  }

  save(attachment: Attachment): Promise<Attachment> {
    return this.attachmentRepository.save(attachment);
  }

  getFileBuffer(storedFilename: string, maxBytes: number): Promise<Buffer> {
    return this.storage.getFileBuffer(storedFilename, maxBytes);
  }

  /**
   * One of the writer's attachments, or a file of another member's entry in a diary shared with them (ADR 0026),
   * which every member may take off or give a poster frame; a sealed or locked entry's never.
   */
  async getWorkableAttachment(userId: number, attachmentId: number): Promise<Attachment> {
    const member = await this.findMemberAttachment(userId, attachmentId);
    return member ?? this.getOwnedAttachment(userId, attachmentId);
  }

  private async findMemberAttachment(userId: number, attachmentId: number): Promise<Attachment | null> {
    if (!this.sharedDiaries || !(await this.sharedDiaries.enabled())) {
      return null;
    }
    return this.attachmentRepository
      .createQueryBuilder('a')
      .innerJoinAndSelect('a.entry', 'e')
      .where('a.id = :attachmentId', { attachmentId })
      .andWhere('e.user_id <> :userId')
      .andWhere(sharedEntrySql('e', ':userId'), { userId })
      .getOne();
  }

  async delete(userId: number, attachmentId: number): Promise<{ success: boolean }> {
    const attachment = await this.getWorkableAttachment(userId, attachmentId);

    await this.removeStoredFiles(storedKeysOf([attachment]));
    await this.attachmentRepository.remove(attachment);
    return { success: true };
  }

  async deleteByEntryId(userId: number, entryId: number): Promise<void> {
    const attachments = await this.attachmentRepository.find({
      where: { userId, entryId },
    });

    await this.removeStoredFiles(storedKeysOf(attachments));
    await this.attachmentRepository.remove(attachments);
  }

  /**
   * Deletes blobs whose attachment rows are already gone, such as the files of entries removed
   * from the recycle bin. A failed delete is logged and skipped so the others still go; the keys
   * that could not be deleted are returned.
   */
  removeStoredFiles(storedFilenames: string[]): Promise<string[]> {
    return this.storage.removeStoredFiles(storedFilenames);
  }
}
