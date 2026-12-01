/** `[[YYYY-MM-DD]]`, `[[YYYY-MM-DD#n]]`, and `[[YYYY-MM-DD#n@username]]` for another writer's entry (ADR 0026). */
const BRACKET_REFERENCE_PATTERN = /\[\[(\d{4}-\d{2}-\d{2})(?:#(\d+))?(?:@([a-z0-9_-]+))?\]\]/gi;
const LEGACY_REFERENCE_PATTERN = /entry\s*\((\d{4}-\d{2}-\d{2})(?:--(\d+))?\)/gi;

/** The entry a reference may name: its day, its number that day, and who wrote it. */
export interface ReferenceTarget {
  readonly date: string;
  readonly index: number;
  /** The target's writer. */
  readonly authorUsername?: string | null;
  /**
   * Whether the entry holding the references has the target's writer: its references without a writer name that
   * writer's entries, since each writer numbers their own entries (true when left out).
   */
  readonly sameAuthor?: boolean;
}

function patternReferencesTarget(pattern: RegExp, content: string, target: ReferenceTarget): boolean {
  pattern.lastIndex = 0;

  let match: RegExpExecArray | null;
  while ((match = pattern.exec(content)) !== null) {
    const [, date, rawIndex, username] = match;
    const referenceIndex = rawIndex ? Number.parseInt(rawIndex, 10) : 1;
    const writerMatches = username
      ? Boolean(target.authorUsername) && username.toLowerCase() === target.authorUsername!.toLowerCase()
      : target.sameAuthor !== false;
    if (date === target.date && referenceIndex === target.index && writerMatches) {
      return true;
    }
  }

  return false;
}

/** Whether `content` links to the target entry. */
export function entryContentReferencesTarget(content: string, target: ReferenceTarget): boolean {
  return patternReferencesTarget(BRACKET_REFERENCE_PATTERN, content, target)
    || patternReferencesTarget(LEGACY_REFERENCE_PATTERN, content, target);
}
