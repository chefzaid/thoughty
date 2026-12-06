import { useState, type ReactNode } from 'react';

import type { TranslationFunction } from '../../types';
import type { Language } from '../../utils/translations';
import { useEntryLifeEvent } from './lifeEventsContext';
import LifeEventDialog from './LifeEventDialog';

/** The life event item of an entry's More actions menu. */
export interface EntryLifeEventMenuAction {
  readonly label: string;
  readonly onSelect: () => void;
}

/**
 * Marking one entry as a life event from its menu, or changing its mark, while Life tracking is on: the menu's item and
 * the dialog it opens. Nothing for an entry another writer wrote, a sealed time capsule or with Life tracking off.
 */
export function useEntryLifeEventAction(
  entry: { readonly id: number; readonly date: string; readonly title?: string | null; readonly sealed_until?: string | null },
  own: boolean,
  isDark: boolean,
  language: Language,
  t: TranslationFunction,
): { action?: EntryLifeEventMenuAction; dialog: ReactNode } {
  const { enabled, event } = useEntryLifeEvent(entry.id);
  const [open, setOpen] = useState(false);
  if (!enabled || !own || entry.sealed_until) return { dialog: null };
  return {
    action: { label: t(event ? 'lifeEventEditAction' : 'lifeEventMarkAction'), onSelect: () => setOpen(true) },
    dialog: open ? <LifeEventDialog entry={entry} event={event} isDark={isDark} language={language} onClose={() => setOpen(false)} t={t} /> : null,
  };
}
