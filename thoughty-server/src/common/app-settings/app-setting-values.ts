/**
 * The announcement and read-only maintenance as stored in `app_settings` (JSON under one key each, the row absent
 * while there is none), and how a process reads them back.
 */

export const ANNOUNCEMENT_SETTING = 'announcement';
export const MAINTENANCE_SETTING = 'maintenance';

/** The longest announcement in one language, and the longest maintenance message. */
export const ANNOUNCEMENT_TEXT_MAX_LENGTH = 500;
export const MAINTENANCE_MESSAGE_MAX_LENGTH = 500;

export const ANNOUNCEMENT_SEVERITIES = ['info', 'warning'] as const;

/** The languages an admin writes an announcement in, each text optional. */
export const ANNOUNCEMENT_LANGUAGES = ['en', 'fr', 'es'] as const;
export type AnnouncementSeverity = (typeof ANNOUNCEMENT_SEVERITIES)[number];

/** A published announcement. A new publication gets a new `id`, which is what a writer's dismissal names. */
export interface StoredAnnouncement {
  id: string;
  /** Plain text in each language; any may be empty, never all three. */
  en: string;
  fr: string;
  es: string;
  severity: AnnouncementSeverity;
  /** When it stops showing (ISO), or null to show until unpublished. */
  endsAt: string | null;
  publishedAt: string;
}

/** Read-only maintenance, while it is on. */
export interface StoredMaintenance {
  /** What the admin tells writers, or null for the app's own words. */
  message: string | null;
  since: string;
}

function parseObject(value: string | undefined): Record<string, unknown> | null {
  if (value === undefined) return null;
  try {
    const parsed: unknown = JSON.parse(value);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

const text = (value: unknown): string => (typeof value === 'string' ? value : '');
const isoDate = (value: unknown): string | null =>
  typeof value === 'string' && !Number.isNaN(Date.parse(value)) ? new Date(value).toISOString() : null;

/** The stored announcement, or null for none (or a row that does not read as one). */
export function readAnnouncement(value: string | undefined): StoredAnnouncement | null {
  const row = parseObject(value);
  const id = text(row?.id);
  const publishedAt = isoDate(row?.publishedAt);
  if (!row || !id || !publishedAt || ANNOUNCEMENT_LANGUAGES.every((language) => !text(row[language]).trim())) return null;
  return {
    id,
    en: text(row.en),
    fr: text(row.fr),
    // Announcements published before Spanish had a text of their own have none
    es: text(row.es),
    severity: row.severity === 'warning' ? 'warning' : 'info',
    endsAt: isoDate(row.endsAt),
    publishedAt,
  };
}

/** Whether the announcement shows at this time: published and not past its end. */
export const isAnnouncementShowing = (announcement: StoredAnnouncement, now: number): boolean =>
  announcement.endsAt === null || Date.parse(announcement.endsAt) > now;

/**
 * Maintenance while its row is there, whatever it holds: a row that does not read keeps the API read-only rather
 * than opening it by mistake.
 */
export function readMaintenance(value: string | undefined): StoredMaintenance | null {
  if (value === undefined) return null;
  const row = parseObject(value);
  const message = text(row?.message).trim();
  return { message: message || null, since: isoDate(row?.since) ?? new Date(0).toISOString() };
}
