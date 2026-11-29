import { ConflictException } from '@nestjs/common';
import { apiError } from '@/common/errors';
import { isEntryLocked, type EntryLockFlags } from '@/common/content-lock';
import type { FeatureFlagsService } from '@/common/feature-flags';
import { entryPublished, notifyRealtime, type RealtimeQueryRunner } from '@/common/realtime/realtime-events';

/**
 * While the `publicSharing` flag is off, no entry becomes public: making one public (a new public entry,
 * a private one changed to public) is refused with `503 FEATURE_DISABLED`. An entry that is already
 * public keeps its visibility, and can be saved as it is or made private.
 */
export async function assertMayPublish(
  featureFlags: FeatureFlagsService,
  visibility: string | undefined,
  currentVisibility?: string,
): Promise<void> {
  if (visibility === 'public' && currentVisibility !== 'public') {
    await featureFlags.assertEnabled('publicSharing');
  }
}

/** A locked entry (or one in a locked diary) stays private: making it public is refused (409). */
export function assertStaysPrivateWhileLocked(entry: Omit<EntryLockFlags, 'userId'>, visibility: string | undefined): void {
  if (visibility === 'public' && isEntryLocked(entry)) {
    throw apiError(ConflictException, 'CONTENT_LOCKED_PRIVATE');
  }
}

type Visibility = { visibility?: string | null; isArchived?: boolean | null };

/**
 * Tells the writer's followers' browsers, once the save has committed, that the writer published: when one of the
 * entries saved (`after`) is public, outside the archive, and was not public before (`before`, in the same order;
 * none for a new entry). One notification for the writer however many entries and followers: each API replica
 * finds its own connected followers. A sealed time capsule stays private, so it announces nothing.
 */
export async function announcePublished(
  runner: RealtimeQueryRunner,
  userId: number,
  after: readonly Visibility[],
  before: readonly Visibility[] = [],
): Promise<void> {
  const published = after.some(
    (entry, index) =>
      entry.visibility === 'public' && !entry.isArchived && before[index]?.visibility !== 'public',
  );
  if (published) await notifyRealtime(runner, [entryPublished(userId)]);
}
