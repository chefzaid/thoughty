import { renderArchiveEntry, type ArchiveEntry, type ArchiveLink } from '@/common/utils';
import { buildZip, type ZipFixtureFile } from '@/common/utils/zip.test-helpers';

/** The bytes of a PNG picture (a 1×1 pixel), as an archive holds a photo. */
export const PNG_BYTES = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);

export const archiveEntry = (overrides: Partial<ArchiveEntry> = {}): ArchiveEntry => ({
  date: '2024-03-05',
  content: 'A long day by the sea.',
  tags: [],
  format: 'markdown',
  visibility: 'private',
  isFavorite: false,
  isArchived: false,
  ...overrides,
});

export interface ArchiveFixtureEntry {
  /** The Markdown file's path in the archive. */
  readonly path: string;
  readonly entry: ArchiveEntry;
  readonly diary?: string | null;
  /** Each file as the entry links it (`path` relative to the entry's folder) with its bytes. */
  readonly files?: readonly (ArchiveLink & { data: Buffer })[];
}

/** A Markdown archive as the export writes it: a README, then each entry's files and its Markdown file. */
export function buildThoughtyArchive(entries: readonly ArchiveFixtureEntry[], extra: readonly ZipFixtureFile[] = []): Promise<Buffer> {
  const files: ZipFixtureFile[] = [{ name: 'README.md', data: '# Thoughty export\n' }];
  for (const { path, entry, diary = null, files: links = [] } of entries) {
    const folder = path.slice(0, path.lastIndexOf('/') + 1);
    for (const link of links) {
      files.push({ name: `${folder}${link.path}`, data: link.data, compress: false });
    }
    files.push({ name: path, data: renderArchiveEntry(entry, diary, links.map(({ data: _data, ...link }) => link)) });
  }
  return buildZip([...files, ...extra]);
}
