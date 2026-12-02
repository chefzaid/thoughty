import { mkdtemp, open, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import JSZip from 'jszip';
import {
  bufferZipSource,
  fileZipSource,
  isSafeZipPath,
  readZipDirectory,
  readZipEntry,
  ZipFormatError,
  ZipLimitError,
  ZipUnsafePathError,
  type ZipLimits,
} from './zip-reader.util';
import { buildZip, centralRecordOffset } from './zip.test-helpers';

const LIMITS: ZipLimits = { maxEntries: 10, maxTotalBytes: 1024 * 1024, maxEntryBytes: 512 * 1024 };

async function directoryOf(archive: Buffer, limits: ZipLimits = LIMITS) {
  return readZipDirectory(bufferZipSource(archive), limits);
}

describe('zip-reader.util', () => {
  const photo = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4, 5, 6, 7, 8]);
  const text = '# A long day\n\n' + 'By the sea, again. '.repeat(200);

  it('reads back what the archive export writes, deflated and stored, in its order', async () => {
    const archive = await buildZip([
      { name: 'Travel/2024/2024-03-05.md', data: text },
      { name: 'Travel/2024/attachments/2024-03-05-beach.jpg', data: photo, compress: false },
      { name: 'Journal/2023/Été à Noël.md', data: '' },
    ]);
    const source = bufferZipSource(archive);
    const entries = await readZipDirectory(source, LIMITS);

    expect(entries.map((entry) => [entry.name, entry.size])).toEqual([
      ['Travel/2024/2024-03-05.md', Buffer.byteLength(text)],
      ['Travel/2024/attachments/2024-03-05-beach.jpg', photo.length],
      ['Journal/2023/Été à Noël.md', 0],
    ]);
    expect((await readZipEntry(source, entries[0])).toString()).toBe(text);
    expect(await readZipEntry(source, entries[1])).toEqual(photo);
    expect((await readZipEntry(source, entries[2])).length).toBe(0);
  });

  it('reads an archive from a file without loading it whole, and one another tool wrote with folders', async () => {
    const zip = new JSZip();
    zip.folder('Diary/2024');
    zip.file('Diary/2024/2024-01-01.md', 'New year', { compression: 'DEFLATE' });
    const folder = await mkdtemp(join(tmpdir(), 'zip-reader-'));
    const path = join(folder, 'archive.zip');
    await writeFile(path, await zip.generateAsync({ type: 'nodebuffer' }));
    const handle = await open(path, 'r');
    try {
      const source = await fileZipSource(handle);
      const entries = await readZipDirectory(source, LIMITS);
      expect(entries.map((entry) => entry.name)).toEqual(['Diary/2024/2024-01-01.md']);
      expect((await readZipEntry(source, entries[0])).toString()).toBe('New year');
    } finally {
      await handle.close();
      await rm(folder, { recursive: true });
    }
  });

  it.each([
    ['../outside.md'],
    ['Diary/../../outside.md'],
    ['/etc/passwd'],
    ['C:/Windows/win.ini'],
    [String.raw`Diary\..\outside.md`],
    ['Diary//2024.md'],
    ['Diary/\u0000.md'],
  ])('refuses the path %j before anything is unpacked', async (name) => {
    expect(isSafeZipPath(name)).toBe(false);
    const archive = await buildZip([{ name: 'README.md', data: 'ok' }, { name, data: 'evil' }]);
    await expect(directoryOf(archive)).rejects.toBeInstanceOf(ZipUnsafePathError);
  });

  it('takes the paths of a folder, with dots inside names', () => {
    expect(isSafeZipPath('Diary/2024/2024-01-01 New year... again.md')).toBe(true);
    expect(isSafeZipPath('Diary/2024/')).toBe(true);
    expect(isSafeZipPath('')).toBe(false);
  });

  it('refuses more entries, or more unpacked bytes in all or in one file, than the limits', async () => {
    const many = await buildZip(Array.from({ length: 11 }, (_, index) => ({ name: `${index}.md`, data: 'x' })));
    await expect(directoryOf(many)).rejects.toBeInstanceOf(ZipLimitError);

    const big = Buffer.alloc(600 * 1024, 1);
    await expect(directoryOf(await buildZip([{ name: 'big.bin', data: big }]))).rejects.toThrow(/big.bin unpacks to/);

    const halves = Array.from({ length: 3 }, (_, index) => ({ name: `${index}.bin`, data: Buffer.alloc(400 * 1024, 1) }));
    await expect(directoryOf(await buildZip(halves))).rejects.toThrow(/unpacks to more than/);
  });

  it('refuses a zip bomb whose file unpacks past the size it declares, without unpacking it whole', async () => {
    // Ten megabytes of zeros deflate to a few kilobytes; the directory is made to declare 1 KB
    const archive = await buildZip([{ name: 'bomb.txt', data: Buffer.alloc(10 * 1024 * 1024) }]);
    const record = centralRecordOffset(archive, 0);
    archive.writeUInt32LE(1024, record + 24);
    const source = bufferZipSource(archive);
    const [entry] = await readZipDirectory(source, LIMITS);

    expect(entry.size).toBe(1024);
    await expect(readZipEntry(source, entry)).rejects.toThrow(/does not unpack to its declared size/);
  });

  it('refuses a file whose bytes do not match its checksum or declared size', async () => {
    const archive = await buildZip([{ name: 'photo.jpg', data: photo, compress: false }]);
    archive.writeUInt32LE(archive.readUInt32LE(centralRecordOffset(archive, 0) + 16) ^ 1, centralRecordOffset(archive, 0) + 16);
    const source = bufferZipSource(archive);
    const [entry] = await readZipDirectory(source, LIMITS);
    await expect(readZipEntry(source, entry)).rejects.toBeInstanceOf(ZipFormatError);
    await expect(readZipEntry(source, { ...entry, localHeaderOffset: entry.localHeaderOffset + 1 })).rejects.toThrow(/Damaged entry/);
    await expect(readZipEntry(source, { ...entry, compressedSize: archive.length })).rejects.toThrow(/Damaged entry/);
  });

  it('refuses what is not a ZIP archive, a damaged directory, encryption, other methods, ZIP64 and a name twice', async () => {
    await expect(directoryOf(Buffer.from('date,index,content'))).rejects.toBeInstanceOf(ZipFormatError);
    await expect(directoryOf(Buffer.alloc(100))).rejects.toThrow('Not a ZIP archive');

    const archive = await buildZip([{ name: 'a.md', data: 'text' }]);
    const record = centralRecordOffset(archive, 0);
    const tampered = (change: (copy: Buffer) => void) => {
      const copy = Buffer.from(archive);
      change(copy);
      return directoryOf(copy);
    };
    await expect(tampered((copy) => copy.writeUInt32LE(0, record))).rejects.toThrow('Damaged ZIP directory');
    await expect(tampered((copy) => copy.writeUInt32LE(archive.length, copy.length - 22 + 16))).rejects.toThrow('Damaged ZIP directory');
    await expect(tampered((copy) => copy.writeUInt16LE(1, record + 8))).rejects.toThrow('Encrypted archive');
    await expect(tampered((copy) => copy.writeUInt16LE(12, record + 10))).rejects.toThrow('Unsupported compression method 12');
    await expect(tampered((copy) => copy.writeUInt16LE(0xffff, copy.length - 22 + 10))).rejects.toThrow('ZIP64 archive');
    await expect(tampered((copy) => copy.writeUInt16LE(0xffff, record + 28))).rejects.toThrow('Damaged ZIP directory');

    const twice = await buildZip([{ name: 'a.md', data: '1' }, { name: 'a.md', data: '2' }]);
    await expect(directoryOf(twice)).rejects.toThrow('The archive holds a.md twice');
  });
});
