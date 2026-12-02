// Entry-related types

import type { components } from '../generated/openapi';

/**
 * A file attached to an entry. Entries list their attachments with the base fields; an upload or a
 * link answers the full record, with its entry and upload time.
 */
export type Attachment = components['schemas']['AttachmentResponseDto']
  & Partial<Pick<components['schemas']['AttachmentRecordResponseDto'], 'entry_id' | 'created_at'>>;

/** Where an entry was written: a name, coordinates, or both. Only the writer sees it. */
export type EntryLocation = components['schemas']['EntryLocationResponseDto'];

export interface Entry {
  id: number;
  /** Optional one-line title. */
  title?: string | null;
  /** Optional time of day (`HH:MM`); it orders the day without renumbering it. */
  time_of_day?: string | null;
  /** Optional mood check-in, from 1 (very low) to 5 (very good). Never shown in the public feed. */
  mood?: number | null;
  /** Feeling words: curated ones by their English key, or the writer's own, lowercased. */
  feelings?: string[];
  /** The place it was written, or null; left out of a sealed or withheld entry. */
  location?: EntryLocation | null;
  content: string;
  tags: string[];
  date: string;
  visibility: "public" | "private" | "selected";
  is_favorite?: boolean;
  is_archived?: boolean;
  is_pinned?: boolean;
  format?: "plain" | "markdown";
  diary_id?: number | null;
  diary_name?: string;
  diary_icon?: string;
  diary_color?: string | null;
  user_id?: number;
  created_at?: string;
  updated_at?: string;
  index?: number;
  attachments?: Attachment[];
  /** With a keyword search: the words and phrases of this entry that matched, as written. */
  search_matches?: string[];
  /**
   * While the entry is a sealed time capsule, when it opens (ISO); its text is then empty and its title,
   * tags, mood and attachments are left out.
   */
  sealed_until?: string | null;
  /** The writer's day (YYYY-MM-DD) on which they asked to reread the entry; from then Highlights shows it until done. */
  reread_on?: string | null;
  /** Whether the writer locked this entry behind their PIN. */
  is_locked?: boolean;
  /** Whether its diary is locked, which locks the entry too. */
  diary_locked?: boolean;
  /**
   * Whether the entry is locked and the request was not unlocked: its text is then empty and its tags, mood,
   * feelings and attachments are left out; its date, title, diary and flags stay.
   */
  withheld?: boolean;
  /**
   * In a shared diary's list, and for an entry a co-writer left behind: who wrote it. Another member's entry has no
   * place or reread day, which are its writer's own.
   */
  author?: EntryAuthor;
  /** On the reader's own entry: the other diaries it is shown in besides its home `diary_id` (ADR 0027). */
  also_in?: number[];
  /**
   * Another member's entry the reader reaches only because its writer shows it in a diary shared with them: `diary_id`
   * is that diary, and the reader only reads it (ADR 0027).
   */
  linked?: boolean;
}

/** Who wrote an entry of a shared diary, and whether it is the reader. */
export type EntryAuthor = components['schemas']['EntryAuthorDto'];

/** Keyword search results come best match first, or by date as without a search. */
export type EntrySearchSort = 'relevance' | 'date';

export interface GroupedEntries {
  [date: string]: Entry[];
}

export interface SourceEntryInfo {
  id: number;
  date: string;
  index: number;
  /**
   * The writer of another member's entry of a shared diary (ADR 0026): its links without a writer name number that
   * writer's entries. Left out for the reader's own entries.
   */
  author?: string | null;
}

/** A batch of the journal list, with the cursors to the batches beside it (null at either end). */
export interface EntriesBatch {
  entries: Entry[];
  /** Entries the filters match. */
  total: number;
  /** Entries listed before this batch. */
  offset: number;
  nextCursor: string | null;
  prevCursor: string | null;
  allTags: string[];
}

/** An earlier version of an entry, as its history lists it. */
export type EntryRevision = components['schemas']['EntryRevisionResponseDto'];

export interface EntryBacklink {
  id: number;
  title?: string | null;
  time_of_day?: string | null;
  content: string;
  tags: string[];
  date: string;
  index: number;
  format?: "plain" | "markdown";
  visibility?: "public" | "private" | "selected";
  is_favorite?: boolean;
  is_archived?: boolean;
  is_pinned?: boolean;
  diary_name?: string;
  diary_icon?: string;
  diary_color?: string | null;
  /** Who wrote it, for an entry of a diary shared with the reader (ADR 0026). */
  author?: EntryAuthor;
}
