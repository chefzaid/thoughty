import type { Entry, TranslationFunction } from '../types';
import { tintedTextClass } from './tintedText';

export type EntryVisibility = Entry['visibility'];

export function getVisibilityButtonClass(visibility: EntryVisibility, theme?: 'light' | 'dark'): string {
  if (visibility === 'public') {
    return 'border-green-500 bg-green-500/10 text-green-500';
  }
  if (visibility === 'selected') {
    return `border-sky-500 bg-sky-500/10 ${tintedTextClass('sky', theme)}`;
  }

  return theme === 'light'
    ? 'border-gray-300 bg-gray-50 text-gray-500'
    : 'border-gray-600 bg-gray-800 text-gray-400';
}

/**
 * What the visibility switch does next: a private entry becomes public, and a public one or one shared with
 * selected people becomes private (choosing selected people has its own button); none chosen yet stays private.
 */
export function nextToggledVisibility(visibility: EntryVisibility | null): 'public' | 'private' {
  return visibility === 'private' ? 'public' : 'private';
}

/**
 * Why the visibility button is as it is: locked by a time capsule, by public sharing being off, or, for a private
 * entry, by the writer being out of the public feed (`publicFeed` false); or what it does.
 */
export function visibilityButtonTitle(
  { timeCapsule, publicSharing, publicFeed = true, visibility }: {
    timeCapsule: unknown;
    publicSharing: boolean;
    publicFeed?: boolean;
    visibility: Entry['visibility'] | null;
  },
  t: TranslationFunction,
): string {
  if (timeCapsule) return t('timeCapsuleVisibilityLocked');
  if (!publicSharing) return t('featureOffPublicVisibility');
  if (!publicFeed && visibility !== 'selected') return t('publicFeedOffVisibility');
  if (visibility === 'selected') return t('selectedTooltip');
  return visibility === 'public' ? t('publicTooltip') : t('privateTooltip');
}

/** Why a private entry cannot be made public now: sharing is off, or the writer is out of the public feed; else null. */
export function publicBlockedTitle(publicSharing: boolean, publicEntries: boolean, t: TranslationFunction): string | null {
  if (!publicSharing) return t('featureOffPublicVisibility');
  if (!publicEntries) return t('publicFeedOffVisibility');
  return null;
}
