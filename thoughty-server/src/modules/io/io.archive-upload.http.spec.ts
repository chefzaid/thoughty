import { accountActivityProvider } from '@/modules/auth/account-activity/account-activity.test-helpers';
import { INestApplication } from '@nestjs/common';
import { existsSync } from 'node:fs';
import request from 'supertest';
import { createValidatedControllerApp, HTTP_SPEC_USER } from '@/common/validation/validation-http.test-helpers';
import { IoController } from './io.controller';
import { IoService } from './io.service';
import { AppImportService } from './app-import.service';
import { MarkdownArchiveService } from './markdown-archive.service';
import { ArchiveImportService } from './archive-import.service';

describe('Markdown archive import routes over HTTP', () => {
  let app: INestApplication;
  const uploads: Express.Multer.File[] = [];
  const archiveImport = {
    preview: jest.fn(async (_userId: number, file: Express.Multer.File) => {
      uploads.push(file);
      return { entries: [], totalCount: 0, duplicates: [], duplicateCount: 0, fileCount: 0 };
    }),
    import: jest.fn(async (_userId: number, file: Express.Multer.File) => {
      uploads.push(file);
      return { success: true };
    }),
  };

  beforeAll(async () => {
    app = await createValidatedControllerApp([IoController], [
      { provide: IoService, useValue: {} },
      { provide: AppImportService, useValue: {} },
      { provide: MarkdownArchiveService, useValue: {} },
      { provide: ArchiveImportService, useValue: archiveImport },
      accountActivityProvider(),
    ]);
  });

  beforeEach(() => {
    jest.clearAllMocks();
    uploads.length = 0;
  });

  afterAll(async () => app.close());

  it('writes the archive to a temporary file, reads the form fields, and deletes the file once answered', async () => {
    await request(app.getHttpServer())
      .post('/api/io/archive/import')
      .field('diaryId', '12')
      .field('skipDuplicates', 'false')
      .attach('file', Buffer.from('PK archive'), 'thoughty.zip')
      .expect(200);

    expect(archiveImport.import).toHaveBeenCalledWith(
      HTTP_SPEC_USER.userId,
      expect.objectContaining({ originalname: 'thoughty.zip', size: 10, path: expect.any(String) }),
      { diaryId: 12, skipDuplicates: false },
    );
    // The cleanup runs as the answer goes out
    for (let tries = 0; tries < 50 && existsSync(uploads[0]!.path); tries++) {
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
    expect(existsSync(uploads[0]!.path)).toBe(false);
  });

  it('previews an archive sent without fields, and refuses a diary that is not a number or a third field', async () => {
    await request(app.getHttpServer()).post('/api/io/archive/preview').attach('file', Buffer.from('PK'), 'a.zip').expect(200);
    expect(archiveImport.preview).toHaveBeenCalledWith(HTTP_SPEC_USER.userId, expect.objectContaining({ size: 2 }), {});

    const notNumber = await request(app.getHttpServer()).post('/api/io/archive/preview').field('diaryId', 'two').attach('file', Buffer.from('PK'), 'a.zip');
    expect(notNumber.status).toBe(400);
    expect(notNumber.body.code).toBe('VALIDATION_FAILED');

    const extra = await request(app.getHttpServer())
      .post('/api/io/archive/import')
      .field('diaryId', '1')
      .field('skipDuplicates', 'true')
      .field('more', 'x')
      .attach('file', Buffer.from('PK'), 'a.zip');
    expect(extra.status).toBeGreaterThanOrEqual(400);
    expect(archiveImport.import).not.toHaveBeenCalled();
  });
});
