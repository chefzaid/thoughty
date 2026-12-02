import type { FileHandle } from 'node:fs/promises';
import { crc32, inflateRawSync } from 'node:zlib';

const LOCAL_FILE_HEADER = 0x04034b50;
const CENTRAL_DIRECTORY_HEADER = 0x02014b50;
const END_OF_CENTRAL_DIRECTORY = 0x06054b50;
const END_RECORD_BYTES = 22;
const MAX_COMMENT_BYTES = 0xffff;
const LOCAL_HEADER_BYTES = 30;
const CENTRAL_HEADER_BYTES = 46;
const FLAG_ENCRYPTED = 0x0001;
const METHOD_STORE = 0;
const METHOD_DEFLATE = 8;
const MAX_UINT16 = 0xffff;
const MAX_UINT32 = 0xffffffff;

/** Random access to the bytes of an archive: a buffer in tests, the temporary file of an upload in the API. */
export interface ZipSource {
  readonly size: number;
  read(position: number, length: number): Promise<Buffer>;
}

export function bufferZipSource(buffer: Buffer): ZipSource {
  return {
    size: buffer.length,
    read: async (position, length) => buffer.subarray(position, position + length),
  };
}

export async function fileZipSource(handle: FileHandle): Promise<ZipSource> {
  const { size } = await handle.stat();
  return {
    size,
    read: async (position, length) => {
      const chunk = Buffer.alloc(length);
      const { bytesRead } = await handle.read(chunk, 0, length, position);
      return chunk.subarray(0, bytesRead);
    },
  };
}

/** What an archive may hold before anything in it is unpacked (see docs/security.md, "Archive imports"). */
export interface ZipLimits {
  /** Files and folders in the directory. */
  readonly maxEntries: number;
  /** What all the files unpack to together, by the sizes the directory declares (each file is held to its own). */
  readonly maxTotalBytes: number;
  /** What one file may unpack to. */
  readonly maxEntryBytes: number;
}

/** The archive is not one this reader takes: not a ZIP file, damaged, encrypted or compressed some other way. */
export class ZipFormatError extends Error {}
/** The archive holds more files, or unpacks to more, than the limits allow (ZIP64 archives included). */
export class ZipLimitError extends Error {}
/** A name in the archive would leave the folder it unpacks to: absolute, with a drive, a backslash or `..`. */
export class ZipUnsafePathError extends Error {}

export interface ZipEntry {
  /** The path inside the archive, `/`-separated, as it was checked. */
  readonly name: string;
  /** The size it unpacks to, as the directory declares it and as unpacking holds it to. */
  readonly size: number;
  readonly compressedSize: number;
  readonly method: number;
  readonly crc: number;
  readonly localHeaderOffset: number;
}

/** A path that stays inside the folder the archive unpacks to: relative, `/`-separated, without `..` or control characters. */
export function isSafeZipPath(name: string): boolean {
  if (!name || name.startsWith('/') || name.includes('\\') || /^[a-z]:/i.test(name) || /[\u0000-\u001f\u007f]/.test(name)) {
    return false;
  }
  const segments = name.replace(/\/$/, '').split('/');
  return segments.every((segment) => segment !== '' && segment !== '..');
}

async function findEndRecord(source: ZipSource): Promise<{ record: Buffer; position: number }> {
  if (source.size < END_RECORD_BYTES) {
    throw new ZipFormatError('Not a ZIP archive');
  }
  const tailLength = Math.min(source.size, END_RECORD_BYTES + MAX_COMMENT_BYTES);
  const tailStart = source.size - tailLength;
  const tail = await source.read(tailStart, tailLength);
  for (let at = tail.length - END_RECORD_BYTES; at >= 0; at--) {
    if (tail.readUInt32LE(at) === END_OF_CENTRAL_DIRECTORY && at + END_RECORD_BYTES + tail.readUInt16LE(at + 20) <= tail.length) {
      return { record: tail.subarray(at, at + END_RECORD_BYTES), position: tailStart + at };
    }
  }
  throw new ZipFormatError('Not a ZIP archive');
}

function readCentralRecord(directory: Buffer, at: number): { entry: ZipEntry; flags: number; next: number } {
  if (at + CENTRAL_HEADER_BYTES > directory.length || directory.readUInt32LE(at) !== CENTRAL_DIRECTORY_HEADER) {
    throw new ZipFormatError('Damaged ZIP directory');
  }
  const nameLength = directory.readUInt16LE(at + 28);
  const next = at + CENTRAL_HEADER_BYTES + nameLength + directory.readUInt16LE(at + 30) + directory.readUInt16LE(at + 32);
  if (next > directory.length) {
    throw new ZipFormatError('Damaged ZIP directory');
  }
  const entry: ZipEntry = {
    method: directory.readUInt16LE(at + 10),
    crc: directory.readUInt32LE(at + 16),
    compressedSize: directory.readUInt32LE(at + 20),
    size: directory.readUInt32LE(at + 24),
    localHeaderOffset: directory.readUInt32LE(at + 42),
    name: directory.toString('utf8', at + CENTRAL_HEADER_BYTES, at + CENTRAL_HEADER_BYTES + nameLength),
  };
  return { entry, flags: directory.readUInt16LE(at + 8), next };
}

/**
 * The files of an archive, in the order the directory lists them, checked before anything is unpacked: the number
 * of entries and the sizes they declare against `limits`, every name against path traversal, and every file for a
 * method this reader unpacks. Folders are left out. ZIP64 archives (past 65,535 files or 4 GB) are refused as too
 * large: no limit lets one in.
 */
export async function readZipDirectory(source: ZipSource, limits: ZipLimits): Promise<ZipEntry[]> {
  const { record, position } = await findEndRecord(source);
  const count = record.readUInt16LE(10);
  const directorySize = record.readUInt32LE(12);
  const directoryOffset = record.readUInt32LE(16);
  if (count === MAX_UINT16 || directoryOffset === MAX_UINT32 || directorySize === MAX_UINT32) {
    throw new ZipLimitError('ZIP64 archive');
  }
  if (count > limits.maxEntries) {
    throw new ZipLimitError(`The archive holds ${count} entries`);
  }
  if (directoryOffset + directorySize > position) {
    throw new ZipFormatError('Damaged ZIP directory');
  }

  const directory = await source.read(directoryOffset, directorySize);
  const entries: ZipEntry[] = [];
  const names = new Set<string>();
  let total = 0;
  let at = 0;
  for (let index = 0; index < count; index++) {
    const { entry, flags, next } = readCentralRecord(directory, at);
    at = next;
    if (!isSafeZipPath(entry.name)) {
      throw new ZipUnsafePathError(`Unsafe path in the archive: ${JSON.stringify(entry.name)}`);
    }
    if (names.has(entry.name)) {
      throw new ZipFormatError(`The archive holds ${entry.name} twice`);
    }
    names.add(entry.name);
    if (entry.name.endsWith('/')) {
      continue;
    }
    if (flags & FLAG_ENCRYPTED) {
      throw new ZipFormatError('Encrypted archive');
    }
    if (entry.method !== METHOD_STORE && entry.method !== METHOD_DEFLATE) {
      throw new ZipFormatError(`Unsupported compression method ${entry.method}`);
    }
    if (entry.size > limits.maxEntryBytes) {
      throw new ZipLimitError(`${entry.name} unpacks to ${entry.size} bytes`);
    }
    total += entry.size;
    if (total > limits.maxTotalBytes) {
      throw new ZipLimitError(`The archive unpacks to more than ${limits.maxTotalBytes} bytes`);
    }
    entries.push(entry);
  }
  return entries;
}

/**
 * One file of the archive, unpacked: never past the size the directory declares (the inflater stops there, so a
 * file that would unpack to more is refused without being unpacked), and checked against its declared size and CRC.
 */
export async function readZipEntry(source: ZipSource, entry: ZipEntry): Promise<Buffer> {
  const header = await source.read(entry.localHeaderOffset, LOCAL_HEADER_BYTES);
  if (header.length < LOCAL_HEADER_BYTES || header.readUInt32LE(0) !== LOCAL_FILE_HEADER) {
    throw new ZipFormatError(`Damaged entry ${entry.name}`);
  }
  const dataStart = entry.localHeaderOffset + LOCAL_HEADER_BYTES + header.readUInt16LE(26) + header.readUInt16LE(28);
  if (dataStart + entry.compressedSize > source.size) {
    throw new ZipFormatError(`Damaged entry ${entry.name}`);
  }
  const data = await source.read(dataStart, entry.compressedSize);

  let content: Buffer;
  if (entry.method === METHOD_STORE) {
    content = data;
  } else {
    try {
      // Node refuses a limit of 0; an empty file is checked by its length below
      content = inflateRawSync(data, { maxOutputLength: Math.max(entry.size, 1) });
    } catch {
      throw new ZipFormatError(`${entry.name} does not unpack to its declared size`);
    }
  }
  if (content.length !== entry.size || crc32(content) !== entry.crc) {
    throw new ZipFormatError(`${entry.name} does not match its declared size and checksum`);
  }
  return content;
}
