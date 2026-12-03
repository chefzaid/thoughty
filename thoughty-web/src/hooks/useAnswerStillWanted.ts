import { useCallback, useEffect, useRef } from 'react';

import { ENTRY_PERMALINK_PARAM } from '../utils/appRouting';

/**
 * What the journal shows, as the writer left it: the page, its address (layout, month, diary, saved search,
 * person, reader) and the list's filters. The entry link is left out: a jump clears it itself before it asks.
 */
export function journalSituation(page: string | null, searchParams: URLSearchParams, filters: unknown): string {
  const params = new URLSearchParams(searchParams);
  params.delete(ENTRY_PERMALINK_PARAM);
  params.sort();
  return JSON.stringify([page, params.toString(), filters]);
}

/**
 * For an answer that moves the journal once it comes (a random entry, a link to an entry, the first entry of a
 * month): the writer may do something else while it is on its way, and a late answer must not undo it. `ask()`
 * notes the situation when the writer asks; the check it returns is false once the situation has changed since (another
 * layout, month, diary, filter or page, even if the writer came back) or the component that asked is gone, so the
 * answer is then dropped.
 */
export function useAnswerStillWanted(situation: string): () => () => boolean {
  // Each change of situation is a move, even one back to where the writer asked; noted as soon as it renders, so a
  // change still on its way to the screen (a navigation is a transition) counts too
  const situationRef = useRef({ situation, moves: 0 });
  if (situationRef.current.situation !== situation) {
    situationRef.current = { situation, moves: situationRef.current.moves + 1 };
  }
  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  return useCallback(() => {
    const asked = situationRef.current.moves;
    return () => mountedRef.current && situationRef.current.moves === asked;
  }, []);
}
