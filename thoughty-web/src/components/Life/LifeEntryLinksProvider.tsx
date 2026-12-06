import { useEffect, useMemo, useState, type ReactNode } from 'react';

import { useFeatureFlag } from '../FeatureFlags/featureFlags';
import type { LifeEntryLink, LifeEvent } from '../../services/api';
import { LifeEntryLinksContext } from './lifeEntryLinksContext';
import { LifeEventsContext } from './lifeEventsContext';
import { useLifeEvents } from './useLifeEvents';
import { useLifeEntryLinks } from './useLifeLinks';

/** Reads the notes on values and the life events while it is shown, and hands each new list up. */
function LinksReader({ onLinks, onEvents }: Readonly<{
  onLinks: (links: readonly LifeEntryLink[] | null) => void;
  onEvents: (events: readonly LifeEvent[] | null) => void;
}>) {
  const links = useLifeEntryLinks();
  const events = useLifeEvents();
  useEffect(() => onLinks(links.data ?? null), [links.data, onLinks]);
  useEffect(() => onEvents(events.data?.events ?? null), [events.data, onEvents]);
  return null;
}

/**
 * The notes on values (ADR 0029 › Links and check-ins) and the life events (› Life timeline, events and state spans) by
 * the entry they are, read once for the whole app while Life tracking is on (the `lifeErp` flag and the writer's switch),
 * so each entry in the journal can link back to its values and show and change its mark. Off, nothing is read and no
 * entry links anywhere or can be marked. Turning it on or off never remounts the app below.
 */
export default function LifeEntryLinksProvider({ enabled, children }: Readonly<{ enabled: boolean; children: ReactNode }>) {
  const lifeErp = useFeatureFlag('lifeErp');
  const on = enabled && lifeErp;
  const [links, setLinks] = useState<readonly LifeEntryLink[] | null>(null);
  const [events, setEvents] = useState<readonly LifeEvent[] | null>(null);
  const byEntry = useMemo(() => {
    const grouped = new Map<number, LifeEntryLink[]>();
    for (const link of (on ? links : null) ?? []) {
      grouped.set(link.entryId, [...(grouped.get(link.entryId) ?? []), link]);
    }
    return grouped;
  }, [on, links]);
  const marks = useMemo(() => ({
    enabled: on,
    byEntry: new Map((on ? events ?? [] : []).map((event) => [event.entryId, event] as const)),
  }), [on, events]);
  return (
    <LifeEntryLinksContext.Provider value={byEntry}>
      <LifeEventsContext.Provider value={marks}>
        {on && <LinksReader onLinks={setLinks} onEvents={setEvents} />}
        {children}
      </LifeEventsContext.Provider>
    </LifeEntryLinksContext.Provider>
  );
}
