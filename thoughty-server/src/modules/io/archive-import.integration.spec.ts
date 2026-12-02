import type { DataSource } from 'typeorm';
import { appSettingsWith } from '@/common/app-settings/app-settings.test-helpers';
import { featureFlagsWith } from '@/common/feature-flags/feature-flags.test-helpers';
import { Attachment, Diary, Entry, Setting, User } from '@/database/entities';
import {
  createPostgresTestDatabase,
  describePostgres,
  POSTGRES_SETUP_TIMEOUT_MS,
  type PostgresTestDatabase,
} from '@/database/postgres-test-database.test-helpers';
import { AttachmentsService } from '@/modules/attachments';
import { EntryMentionsService } from '@/modules/entries/entry-mentions.service';
import { sharedDiaryAccessOn } from '@/modules/shared-diaries/shared-diaries.test-helpers';
import { buildTimeCapsuleBed } from '@/modules/time-capsules/time-capsules.integration.test-helpers';
import { timeCapsuleServiceOn } from '@/modules/time-capsules/time-capsules.test-helpers';
import { ArchiveImportService } from './archive-import.service';
import { PNG_BYTES } from './archive-import.test-helpers';
import { importDiaryLinksOn } from './import-diary-links.test-helpers';
import { IoService } from './io.service';
import { MarkdownArchiveService } from './markdown-archive.service';

/**
 * Exporting a journal as CSV or as a Markdown archive and importing the file back gives the same journal, on
 * PostgreSQL: every field each format carries, the other diaries an entry is shown in (ADR 0027) and, for the archive,
 * the files with their names, types, bytes and transcripts, and the pictures the text places.
 */
describePostgres('PostgreSQL round trip of the CSV export and the Markdown archive', () => {
  let database: PostgresTestDatabase;
  let dataSource: DataSource;
  let bed: ReturnType<typeof buildTimeCapsuleBed>;
  let io: IoService;
  let archives: MarkdownArchiveService;
  let archiveImport: ArchiveImportService;
  let attachments: AttachmentsService;
  const storage = new Map<string, Buffer>();
  const ids = { ana: 0 };
  const diary = { mine: 0, travel: 0, notes: 0 };

  const query = (sql: string, parameters: unknown[] = []) => dataSource.query(sql, parameters);
  const clear = async () => {
    await query('DELETE FROM attachments');
    await query('DELETE FROM entries');
  };

  /** The writer's journal as both formats can bring it back, oldest first. */
  const journal = async () =>
    query(
      `SELECT to_char(e.date, 'YYYY-MM-DD') AS date, e.index, e.title, to_char(e.time_of_day, 'HH24:MI') AS time, e.mood, e.feelings,
              e.tags, e.content, e.format, e.visibility, e.is_favorite, e.is_archived, d.name AS diary,
              COALESCE(ARRAY_AGG(xd.name ORDER BY xd.name) FILTER (WHERE xd.name IS NOT NULL), '{}') AS also_in
         FROM entries e JOIN diaries d ON d.id = e.diary_id
         LEFT JOIN entry_diaries x ON x.entry_id = e.id LEFT JOIN diaries xd ON xd.id = x.diary_id
        WHERE e.user_id = $1 GROUP BY e.id, d.name ORDER BY e.date, e.index`,
      [ids.ana],
    );
  /** Each attachment with its entry's text, its bytes as stored and its transcript, in the order they were added. */
  const files = async () =>
    Promise.all(
      ((await query(
        `SELECT a.id, a.original_filename, a.mimetype, a.size, a.stored_filename, a.transcript, e.title
           FROM attachments a JOIN entries e ON e.id = a.entry_id WHERE a.user_id = $1 ORDER BY a.id`,
        [ids.ana],
      )) as { id: number; original_filename: string; mimetype: string; size: number; stored_filename: string; transcript: string | null; title: string }[]).map(
        (row) => ({ entry: row.title, name: row.original_filename, mimetype: row.mimetype, size: row.size, transcript: row.transcript, bytes: storage.get(row.stored_filename) }),
      ),
    );
  const upload = (entryId: number, name: string, mimetype: string, buffer: Buffer) =>
    attachments.upload(ids.ana, { originalname: name, mimetype, size: buffer.length, buffer } as Express.Multer.File, entryId);
  const exportArchive = async (diaryId?: number): Promise<Express.Multer.File> => {
    const chunks: Buffer[] = [];
    await (await archives.prepare(ids.ana, diaryId, '2026-12-02')).write(async (chunk) => {
      chunks.push(chunk);
    });
    const buffer = Buffer.concat(chunks);
    return { originalname: 'thoughty.zip', mimetype: 'application/zip', size: buffer.length, buffer } as Express.Multer.File;
  };

  /** Ana's journal: a coast trip in Travel shown in Notes, with a placed picture, a recording and a PDF; two quiet days. */
  const writeJournal = async () => {
    const coast = await bed.journal.create(ids.ana, {
      text: 'Draft',
      title: 'Coast, again',
      timeOfDay: '08:30',
      mood: 4,
      feelings: ['calm', 'hopeful'],
      tags: ['trip', 'sea'],
      date: '2026-11-20',
      diaryId: diary.travel,
      alsoInDiaryIds: [diary.notes],
      format: 'markdown',
    });
    const picture = await upload(coast.entryId, 'pier [1].png', 'image/png', PNG_BYTES);
    const recording = await upload(coast.entryId, 'voice.webm', 'audio/webm', Buffer.from('webm recording bytes'));
    await upload(coast.entryId, 'tickets.pdf', 'application/pdf', Buffer.from('%PDF-1.4 tickets'));
    await query('UPDATE attachments SET transcript = $1 WHERE id = $2', ['We walked to the pier.\n\nThen home.', recording.id]);
    await query('UPDATE entries SET content = $1 WHERE id = $2', [
      `The pier, "at last"\n\n![The pier, at dawn](attachment:${picture.id})\n\n- [x] Swim\n- [ ] Write it down`,
      coast.entryId,
    ]);
    const quiet = await bed.journal.create(ids.ana, { text: 'A quiet day, at home', tags: [], date: '2026-11-20', diaryId: diary.mine, title: 'Quiet' });
    await query('UPDATE entries SET is_favorite = true, is_archived = true WHERE id = $1', [quiet.entryId]);
    await bed.journal.create(ids.ana, { text: 'Plain words\nover two lines', tags: ['plain'], date: '2026-11-21', diaryId: diary.mine, title: 'Plain' });
  };

  beforeAll(async () => {
    database = await createPostgresTestDatabase();
    dataSource = database.dataSource;
    bed = buildTimeCapsuleBed(dataSource);
    const entries = dataSource.getRepository(Entry);
    const shared = sharedDiaryAccessOn(dataSource);
    attachments = new AttachmentsService(dataSource.getRepository(Attachment), entries, appSettingsWith(), featureFlagsWith(), shared);
    jest.spyOn(attachments, 'putObject').mockImplementation(async (key, file) => {
      storage.set(key, Buffer.from(file.buffer));
    });
    jest.spyOn(attachments, 'getFileBuffer').mockImplementation(async (key) => storage.get(key) as Buffer);
    const config = { getConfig: async () => ({ language: 'en' }) };
    io = new IoService(
      entries, dataSource.getRepository(Setting), dataSource.getRepository(Diary), dataSource.getRepository(User),
      new EntryMentionsService(entries), timeCapsuleServiceOn(dataSource), attachments, config as never, featureFlagsWith(), shared,
      importDiaryLinksOn(dataSource, shared),
    );
    archives = new MarkdownArchiveService(entries, dataSource.getRepository(Diary), attachments, config as never, timeCapsuleServiceOn(dataSource), shared);
    archiveImport = new ArchiveImportService(entries, dataSource.getRepository(Attachment), io, attachments, appSettingsWith());

    [{ id: ids.ana }] = await query(`INSERT INTO users (username, email, auth_provider) VALUES ('ana', 'ana@example.com', 'local') RETURNING id`);
    const diaries = dataSource.getRepository(Diary);
    diary.mine = (await diaries.save({ userId: ids.ana, name: 'Mine', isDefault: true, position: 0 })).id;
    diary.travel = (await diaries.save({ userId: ids.ana, name: 'Travel', position: 1 })).id;
    diary.notes = (await diaries.save({ userId: ids.ana, name: 'Notes', position: 2 })).id;
  }, POSTGRES_SETUP_TIMEOUT_MS);

  beforeEach(async () => {
    await clear();
    storage.clear();
    await writeJournal();
  });

  afterAll(async () => {
    await database?.drop();
  });

  it('brings every column of a CSV export back, the other diaries and the favourite and archived marks included', async () => {
    const before = await journal();
    const csv = String((await io.export(ids.ana, undefined, true, 'csv')).content);
    await clear();

    await expect(io.preview(ids.ana, { content: csv, format: 'csv' })).resolves.toMatchObject({ totalCount: 3, duplicateCount: 0 });
    await expect(io.import(ids.ana, { content: csv, format: 'csv' })).resolves.toEqual(
      expect.objectContaining({ importedCount: 3, skippedCount: 0, alsoInLinkedCount: 1, alsoInSkippedCount: 0, createdDiaries: [] }),
    );

    // A CSV file carries no attachments: the placed picture keeps its alt text, as from the other text formats
    expect(await journal()).toEqual(
      before.map((row: { content: string }) => ({ ...row, content: row.content.replace(/!\[([^\]]*)\]\(attachment:\d+\)/, '$1') })),
    );
    // Once more: every entry is a duplicate, the one whose picture became its alt text included
    await expect(io.import(ids.ana, { content: csv, format: 'csv' })).resolves.toMatchObject({ importedCount: 0, skippedCount: 3 });
  });

  it('brings a Markdown archive back whole: entries, other diaries, files with their bytes and transcripts, placed pictures', async () => {
    const before = await journal();
    const filesBefore = await files();
    const archive = await exportArchive();
    await clear();
    storage.clear();

    await expect(archiveImport.preview(ids.ana, archive, {})).resolves.toMatchObject({ totalCount: 3, duplicateCount: 0, fileCount: 3 });
    await expect(archiveImport.import(ids.ana, archive, {})).resolves.toEqual(
      expect.objectContaining({ importedCount: 3, skippedCount: 0, alsoInLinkedCount: 1, attachedCount: 3, attachmentsSkippedCount: 0, createdDiaries: [] }),
    );

    const after = await journal();
    const filesAfter = await files();
    const [picture] = (await query(`SELECT id FROM attachments WHERE original_filename = 'pier [1].png'`)) as { id: number }[];
    expect(after).toEqual(
      before.map((row: { content: string }) => ({ ...row, content: row.content.replace(/attachment:\d+/, `attachment:${picture.id}`) })),
    );
    expect(filesAfter).toEqual(filesBefore);
    expect(filesAfter.map((file) => file.name)).toEqual(['pier [1].png', 'voice.webm', 'tickets.pdf']);

    // Once more: every entry is a duplicate, and none of its files is attached again
    await expect(archiveImport.preview(ids.ana, archive, {})).resolves.toMatchObject({ duplicateCount: 3 });
    await expect(archiveImport.import(ids.ana, archive, {})).resolves.toMatchObject({ importedCount: 0, skippedCount: 3, attachedCount: 0 });
  });

  it('imports one diary’s archive into the diary chosen, which is then the entry’s home', async () => {
    const archive = await exportArchive(diary.travel);
    await clear();

    const result = await archiveImport.import(ids.ana, archive, { diaryId: diary.notes });

    // Notes, the other diary the archive names, is now the entry's home: that link is left out and counted
    expect(result).toMatchObject({ importedCount: 1, attachedCount: 3, alsoInLinkedCount: 0, alsoInSkippedCount: 1 });
    expect(await journal()).toEqual([expect.objectContaining({ title: 'Coast, again', diary: 'Notes', also_in: [] })]);
  });
});
