import { createHash } from 'node:crypto';

/** Lowercase hexadecimal SHA-256 digest of a UTF-8 string. */
export function sha256Hex(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}
