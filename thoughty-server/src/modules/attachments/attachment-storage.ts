import { BadRequestException, type Logger, ServiceUnavailableException } from '@nestjs/common';
import {
  CreateBucketCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  HeadBucketCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { createReadStream } from 'node:fs';
import type { Readable } from 'node:stream';
import { apiError } from '@/common/errors';
import type { ByteRange } from '@/common/utils';

/** A stored file opened for reading, whole or one byte range of it. */
export interface OpenedAttachmentFile {
  stream: Readable;
  contentLength?: number;
}

/**
 * S3/MinIO object storage adapter for attachment files and video poster frames.
 */
export class AttachmentStorage {
  private readonly s3: S3Client | null;
  private readonly bucket: string;

  constructor(private readonly logger: Logger) {
    this.bucket = process.env.S3_BUCKET || 'thoughty-attachments';
    const isProduction = process.env.NODE_ENV === 'production';
    const accessKeyId = process.env.S3_ACCESS_KEY || (isProduction ? '' : 'minioadmin');
    const secretAccessKey = process.env.S3_SECRET_KEY || (isProduction ? '' : 'minioadmin');
    if (isProduction && (accessKeyId === 'minioadmin' || secretAccessKey === 'minioadmin')) {
      throw new Error('S3_ACCESS_KEY and S3_SECRET_KEY must not use default minioadmin credentials in production');
    }
    if (!accessKeyId || !secretAccessKey) {
      this.s3 = null;
      this.logger.warn('S3_ACCESS_KEY and S3_SECRET_KEY are not configured; attachment storage is disabled');
      return;
    }
    this.s3 = new S3Client({
      endpoint: process.env.S3_ENDPOINT || 'http://localhost:9000',
      region: process.env.S3_REGION || 'us-east-1',
      credentials: { accessKeyId, secretAccessKey },
      forcePathStyle: true,
    });
  }

  private requireS3(): S3Client {
    if (!this.s3) {
      throw new ServiceUnavailableException('Attachment storage is not configured');
    }
    return this.s3;
  }

  async ensureBucket(): Promise<void> {
    if (!this.s3) {
      return;
    }
    try {
      await this.s3.send(new HeadBucketCommand({ Bucket: this.bucket }));
    } catch {
      try {
        await this.s3.send(new CreateBucketCommand({ Bucket: this.bucket }));
        this.logger.log(`Created S3 bucket: ${this.bucket}`);
      } catch (createErr) {
        this.logger.warn(`Could not create S3 bucket: ${(createErr as Error).message}`);
      }
    }
  }

  /** Stores a file from memory, or streams it from the temporary file of a disk upload. */
  async putObject(key: string, file: Express.Multer.File, contentType: string): Promise<void> {
    await this.requireS3().send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: file.buffer ?? createReadStream(file.path),
        ContentLength: file.size,
        ContentType: contentType,
      }),
    );
  }

  async getFileStream(storedFilename: string): Promise<{ stream: Readable; contentType: string }> {
    const result = await this.requireS3().send(
      new GetObjectCommand({
        Bucket: this.bucket,
        Key: storedFilename,
      }),
    );
    return {
      stream: result.Body as Readable,
      contentType: result.ContentType || 'application/octet-stream',
    };
  }

  /** Opens a stored file, or only the bytes of `range`, as a video player asks for when it seeks. */
  async openFile(key: string, range?: ByteRange): Promise<OpenedAttachmentFile> {
    const result = await this.requireS3().send(
      new GetObjectCommand({
        Bucket: this.bucket,
        Key: key,
        ...(range ? { Range: `bytes=${range.start}-${range.end}` } : {}),
      }),
    );
    return { stream: result.Body as Readable, contentLength: result.ContentLength };
  }

  async getFileBuffer(storedFilename: string, maxBytes: number): Promise<Buffer> {
    const { stream } = await this.getFileStream(storedFilename);
    const chunks: Buffer[] = [];
    let totalBytes = 0;

    for await (const chunk of stream) {
      const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      totalBytes += buffer.length;
      if (totalBytes > maxBytes) {
        stream.destroy();
        throw apiError(BadRequestException, 'ATTACHMENT_EXPORT_TOO_LARGE');
      }
      chunks.push(buffer);
    }

    return Buffer.concat(chunks, totalBytes);
  }

  /**
   * Deletes blobs whose attachment rows are already gone, such as the files of entries removed
   * from the recycle bin. A failed delete is logged and skipped so the others still go; the keys
   * that could not be deleted are returned.
   */
  async removeStoredFiles(storedFilenames: string[]): Promise<string[]> {
    if (!this.s3) {
      return [...storedFilenames];
    }
    const failed: string[] = [];
    for (const storedFilename of storedFilenames) {
      try {
        await this.s3.send(
          new DeleteObjectCommand({
            Bucket: this.bucket,
            Key: storedFilename,
          }),
        );
      } catch (err) {
        this.logger.warn(`Could not delete S3 object ${storedFilename}: ${(err as Error).message}`);
        failed.push(storedFilename);
      }
    }
    return failed;
  }
}
