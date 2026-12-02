import { ZipWriter } from './zip-writer.util';

export interface ZipFixtureFile {
  readonly name: string;
  readonly data: Buffer | string;
  /** Deflated unless false, as the archive export writes text (photos and recordings are stored). */
  readonly compress?: boolean;
}

/** A ZIP archive written by the archive export's own writer. */
export async function buildZip(files: readonly ZipFixtureFile[]): Promise<Buffer> {
  const chunks: Buffer[] = [];
  const writer = new ZipWriter(async (chunk) => {
    chunks.push(chunk);
  });
  for (const file of files) {
    await writer.addFile(file.name, file.data, { compress: file.compress });
  }
  await writer.finish();
  return Buffer.concat(chunks);
}

/** The offset of the central directory record of the `position`-th file, for specs that tamper with it. */
export function centralRecordOffset(archive: Buffer, position: number): number {
  let at = archive.readUInt32LE(archive.length - 22 + 16);
  for (let index = 0; index < position; index++) {
    at += 46 + archive.readUInt16LE(at + 28) + archive.readUInt16LE(at + 30) + archive.readUInt16LE(at + 32);
  }
  return at;
}
