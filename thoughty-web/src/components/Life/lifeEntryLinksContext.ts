import { createContext, useContext } from 'react';

import type { LifeEntryLink } from '../../services/api';

const NO_LINKS: readonly LifeEntryLink[] = [];

/** The notes on values by the entry they are; empty outside `LifeEntryLinksProvider`. */
export const LifeEntryLinksContext = createContext<ReadonlyMap<number, readonly LifeEntryLink[]>>(new Map());

/** The values an entry is a note on; none outside the provider or while Life tracking is off. */
export function useEntryLifeLinks(entryId: number): readonly LifeEntryLink[] {
  return useContext(LifeEntryLinksContext).get(entryId) ?? NO_LINKS;
}
