import { createContext, useContext } from 'react';

import type { LifeEvent } from '../../services/api';

/** Whether Life tracking is on, and the life events by the entry they mark; off and empty outside `LifeEntryLinksProvider`. */
export interface LifeEventsByEntry {
  readonly enabled: boolean;
  readonly byEntry: ReadonlyMap<number, LifeEvent>;
}

export const LifeEventsContext = createContext<LifeEventsByEntry>({ enabled: false, byEntry: new Map() });

/** Whether entries can be marked as life events here (Life tracking on), and the mark of an entry, if any. */
export function useEntryLifeEvent(entryId: number): { readonly enabled: boolean; readonly event: LifeEvent | null } {
  const { enabled, byEntry } = useContext(LifeEventsContext);
  return { enabled, event: byEntry.get(entryId) ?? null };
}
