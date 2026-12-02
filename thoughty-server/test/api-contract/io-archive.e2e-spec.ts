import { buildZip } from '@/common/utils/zip.test-helpers';
import { describeContract } from './contract-suite';
import { createEntry, PNG_PIXEL } from './contract-fixtures';

type ListedEntry = { id: number; title: string | null; mood: number | null; content: string; diary_id: number; attachments: { id: number; original_filename: string }[] };

/** Thoughty's own CSV export and Markdown archive imported back: the same preview, duplicates and summary as a file import. */
describeContract('io-archive', (context) => {
  const call: typeof context.client.call = (operation, options) => context.client.call(operation, options);
  const listed = async (as: typeof context.alice) =>
    ((await call('GET /api/entries', { as, query: new URLSearchParams({ limit: '20', archiveStatus: 'all' }), status: 200 })).body as {
      entries: ListedEntry[];
    }).entries;
  const zipFile = (buffer: Buffer) => ({ field: 'file', buffer, filename: 'thoughty.zip', contentType: 'application/zip' });

  it('imports its CSV export back, and refuses a CSV file that is not Thoughty’s', async () => {
    const { alice } = context;
    await createEntry(context, alice, { text: 'Coast, "at last"\nover two lines', title: 'Coast', mood: 4, tags: ['sea'], date: '2024-07-01' });
    const exported = await call('GET /api/io/export', { as: alice, query: { format: 'csv', includeVisibility: 'true' }, status: 200, contentType: /^text\/csv/ });
    const csv = exported.text;

    await call('POST /api/io/preview', { as: alice, json: { content: csv, format: 'csv' }, status: 200 }).then((preview) =>
      expect(preview.body).toMatchObject({ totalCount: 1, duplicateCount: 1 }),
    );
    await call('DELETE /api/entries/all', { as: alice, status: 200 });
    const imported = await call('POST /api/io/import', { as: alice, json: { content: csv, format: 'csv', skipDuplicates: true }, status: 200 });
    expect(imported.body).toMatchObject({ importedCount: 1, skippedCount: 0 });
    expect((await listed(alice)).map(({ title, mood, content }) => ({ title, mood, content }))).toEqual([
      { title: 'Coast', mood: 4, content: 'Coast, "at last"\nover two lines' },
    ]);

    await call('POST /api/io/preview', { as: alice, json: { content: 'Date,Amount\n2024-01-01,3', format: 'csv' }, status: 400, code: 'IMPORT_CSV_NOT_THOUGHTY' });
    await call('POST /api/io/import', { as: alice, json: { content: `${csv}\r\n2024-07-02,1,,,,,,,,plain,1,1,"cut`, format: 'csv' }, status: 400, code: 'IMPORT_CSV_INVALID' });
    await call('POST /api/io/preview', { as: alice, json: { content: csv, format: 'xlsx' }, status: 400, code: 'VALIDATION_FAILED' });
    await call('DELETE /api/entries/all', { as: alice, status: 200 });
  });

  it('previews and imports its Markdown archive with the files, into the diary chosen, never another writer’s', async () => {
    const { alice, bob } = context;
    const picture = (await call('POST /api/attachments/upload', {
      as: alice,
      multipart: { files: [{ field: 'file', buffer: PNG_PIXEL, filename: 'pier.png', contentType: 'image/png' }] },
      status: 201,
    })).body as { id: number };
    await createEntry(context, alice, { text: `Pier ![The pier](attachment:${picture.id})`, format: 'markdown', title: 'Pier', date: '2024-07-03' });
    const archive = (await call('GET /api/io/export', { as: alice, query: { format: 'zip' }, status: 200, binary: true, contentType: /^application\/zip/ }))
      .body as Buffer;
    const diary = (await call('POST /api/diaries', {
      as: alice,
      json: { name: 'Restored', visibility: 'private', goalType: null, goalTarget: null },
      status: 201,
    })).body as { id: number };
    await call('DELETE /api/entries/all', { as: alice, status: 200 });

    const preview = await call('POST /api/io/archive/preview', {
      as: alice,
      multipart: { fields: { diaryId: String(diary.id) }, files: [zipFile(archive)] },
      status: 200,
    });
    expect(preview.body).toMatchObject({ totalCount: 1, duplicateCount: 0, fileCount: 1 });
    const imported = await call('POST /api/io/archive/import', {
      as: alice,
      multipart: { fields: { diaryId: String(diary.id), skipDuplicates: 'true' }, files: [zipFile(archive)] },
      status: 200,
    });
    expect(imported.body).toMatchObject({ importedCount: 1, skippedCount: 0, attachedCount: 1, attachmentsSkippedCount: 0 });
    const [entry] = await listed(alice);
    expect(entry).toMatchObject({ title: 'Pier', diary_id: diary.id, attachments: [{ original_filename: 'pier.png' }] });
    expect(entry!.content).toBe(`Pier ![The pier](attachment:${entry!.attachments[0]!.id})`);

    await call('POST /api/io/archive/import', {
      as: bob,
      multipart: { fields: { diaryId: String(diary.id) }, files: [zipFile(archive)] },
      status: 404,
      code: 'DIARY_NOT_FOUND',
    });
    await call('POST /api/io/archive/preview', { as: alice, multipart: { fields: { diaryId: 'two' }, files: [zipFile(archive)] }, status: 400, code: 'VALIDATION_FAILED' });
  });

  it('refuses a missing file, a file that is not a ZIP archive, a path out of the archive and a ZIP without entries', async () => {
    const { alice } = context;
    await call('POST /api/io/archive/preview', { as: alice, multipart: { fields: {} }, status: 400, code: 'IMPORT_CONTENT_REQUIRED' });
    await call('POST /api/io/archive/preview', { as: alice, multipart: { files: [zipFile(Buffer.from('date,index'))] }, status: 400, code: 'IMPORT_ARCHIVE_INVALID' });
    const unsafe = await buildZip([{ name: '../../escape.md', data: '---\ndate: 2024-01-01\n---\nOut' }]);
    await call('POST /api/io/archive/import', { as: alice, multipart: { files: [zipFile(unsafe)] }, status: 400, code: 'IMPORT_ARCHIVE_UNSAFE' });
    const foreign = await buildZip([{ name: 'notes/todo.md', data: '# To do' }]);
    await call('POST /api/io/archive/import', { as: alice, multipart: { files: [zipFile(foreign)] }, status: 400, code: 'IMPORT_ARCHIVE_NOT_THOUGHTY' });
  });
});
