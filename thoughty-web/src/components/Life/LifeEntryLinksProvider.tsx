import { useEffect, useMemo, useState, type ReactNode } from 'react';

import { useFeatureFlag } from '../FeatureFlags/featureFlags';
import type { LifeEntryLink } from '../../services/api';
import { LifeEntryLinksContext } from './lifeEntryLinksContext';
import { useLifeEntryLinks } from './useLifeLinks';

/** Reads the notes on values while it is shown, and hands each new list up. */
function LinksReader({ onLinks }: Readonly<{ onLinks: (links: readonly LifeEntryLink[] | null) => void }>) {
  const links = useLifeEntryLinks();
  useEffect(() => onLinks(links.data ?? null), [links.data, onLinks]);
  return null;
}

/**
 * The notes on values (ADR 0029 › Links and check-ins) by the entry they are, read once for the whole app while Life
 * tracking is on (the `lifeErp` flag and the writer's switch), so each entry in the journal can link back to its values.
 * Off, nothing is read and no entry links anywhere. Turning it on or off never remounts the app below.
 */
export default function LifeEntryLinksProvider({ enabled, children }: Readonly<{ enabled: boolean; children: ReactNode }>) {
  const lifeErp = useFeatureFlag('lifeErp');
  const on = enabled && lifeErp;
  const [links, setLinks] = useState<readonly LifeEntryLink[] | null>(null);
  const byEntry = useMemo(() => {
    const grouped = new Map<number, LifeEntryLink[]>();
    for (const link of (on ? links : null) ?? []) {
      grouped.set(link.entryId, [...(grouped.get(link.entryId) ?? []), link]);
    }
    return grouped;
  }, [on, links]);
  return (
    <LifeEntryLinksContext.Provider value={byEntry}>
      {on && <LinksReader onLinks={setLinks} />}
      {children}
    </LifeEntryLinksContext.Provider>
  );
}
