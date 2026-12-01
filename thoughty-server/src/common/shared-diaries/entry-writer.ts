import type { Entry } from '@/database/entities';

/** The writer columns an entry is read with for {@link entryWriterName}. */
type WriterColumns = Pick<Entry, 'byFormerMember' | 'formerAuthor' | 'user'>;

/**
 * Who wrote the entry, as a book or an export of a whole shared diary names them (ADR 0026, slice 4): the co-writer
 * who left it behind, or its writer; null for a former member whose account is gone. The entry must be read with
 * its writers (`joinEntryAuthors`).
 */
export function entryWriterName(entry: WriterColumns): string | null {
  return (entry.byFormerMember ? entry.formerAuthor?.username : entry.user?.username) ?? null;
}

/** The entry as a book or an export shows it to `readerId`: another member's place is theirs, and stays out. */
export function withoutOthersPlace<T extends Pick<Entry, 'userId' | 'locationName' | 'latitude' | 'longitude'>>(entry: T, readerId: number): T {
  return entry.userId === readerId ? entry : { ...entry, locationName: null, latitude: null, longitude: null };
}
