import { ConflictException } from '@nestjs/common';
import { apiError } from '@/common/errors';
import { isEntryLocked, type EntryLockFlags } from '@/common/content-lock';
import { assertInPublicFeed, assertMayShare, type SharingQueryRunner } from '@/common/entry-audience';
import type { FeatureFlagsService } from '@/common/feature-flags';
import { entryPublished, notifyRealtime, type RealtimeQueryRunner } from '@/common/realtime/realtime-events';

/** Whether an entry of this visibility reaches someone else: public, or shared with selected people. */
export function isShared(visibility: string | null | undefined): boolean {
  return visibility === 'public' || visibility === 'selected';
}

/** What deciding whether a writer may share needs: the flags, a way to query, and the writer. */
export interface PublishCheck {
  readonly featureFlags: FeatureFlagsService;
  readonly runner: SharingQueryRunner;
  readonly userId: number;
}

/**
 * While the `publicSharing` flag is off, no entry becomes shared: making one public or shared with selected people
 * (a new one, or a private one changed) is refused with `503 FEATURE_DISABLED`; while moderation suspended or banned
 * the writer from sharing, with `403 SHARING_RESTRICTED`; and making one public while the writer turned **Share in
 * the public feed** off, with `403 PUBLIC_FEED_OFF` (ADR 0028). An entry already shared keeps its visibility, and can
 * be saved as it is or made private.
 */
export async function assertMayPublish(
  { featureFlags, runner, userId }: PublishCheck,
  visibility: string | undefined,
  currentVisibility?: string,
): Promise<void> {
  if (isShared(visibility) && currentVisibility !== visibility) {
    await featureFlags.assertEnabled('publicSharing');
    await assertMayShare(runner, userId);
    if (visibility === 'public') await assertInPublicFeed(runner, userId);
  }
}

/** A locked entry (or one in a locked diary) stays private: sharing it in any way is refused (409). */
export function assertStaysPrivateWhileLocked(entry: Omit<EntryLockFlags, 'userId'>, visibility: string | undefined): void {
  if (isShared(visibility) && isEntryLocked(entry)) {
    throw apiError(ConflictException, 'CONTENT_LOCKED_PRIVATE');
  }
}

type Published = { id?: number; visibility?: string | null; isArchived?: boolean | null };

/**
 * Tells the writer's followers' browsers, once the save has committed, that the writer published: the entries saved
 * (`after`) that are shared (public or with selected people), outside the archive, and were not shared that way
 * before (`before`, in the same order; none for a new entry). One notification for the writer however many entries
 * and followers: each API replica finds its own connected followers whom the feed shows one of them. A sealed time
 * capsule stays private, so it announces nothing.
 */
export async function announcePublished(
  runner: RealtimeQueryRunner,
  userId: number,
  after: readonly Published[],
  before: readonly Published[] = [],
): Promise<void> {
  const published = after
    .filter(
      (entry, index) =>
        isShared(entry.visibility) && !entry.isArchived && before[index]?.visibility !== entry.visibility,
    )
    .flatMap((entry) => (entry.id === undefined ? [] : [entry.id]));
  if (published.length > 0) await notifyRealtime(runner, [entryPublished(userId, published)]);
}
