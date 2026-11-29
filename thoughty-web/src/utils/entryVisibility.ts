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

/** Why the visibility button is as it is: locked by a time capsule or by public sharing being off, or what it does. */
export function visibilityButtonTitle(
  { timeCapsule, publicSharing, visibility }: { timeCapsule: unknown; publicSharing: boolean; visibility: Entry['visibility'] | null },
  t: TranslationFunction,
): string {
  if (timeCapsule) return t('timeCapsuleVisibilityLocked');
  if (!publicSharing) return t('featureOffPublicVisibility');
  if (visibility === 'selected') return t('selectedTooltip');
  return visibility === 'public' ? t('publicTooltip') : t('privateTooltip');
}
