import { useCallback, useEffect, useRef, useState } from 'react';

export type CopyStatus = 'idle' | 'copied' | 'failed';

/**
 * Writes text to the system clipboard and tracks `'idle' | 'copied' | 'failed'` feedback.
 * When `resetAfterMs` is given, returns to `'idle'` after that delay and cleans up the timer on unmount.
 */
export function useCopyToClipboard(resetAfterMs?: number) {
  const [status, setStatus] = useState<CopyStatus>('idle');
  const timerRef = useRef<number | null>(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => clearTimer, [clearTimer]);

  const reset = useCallback(() => {
    clearTimer();
    setStatus('idle');
  }, [clearTimer]);

  const copy = useCallback(async (text: string): Promise<boolean> => {
    clearTimer();
    try {
      await navigator.clipboard.writeText(text);
      setStatus('copied');
      if (resetAfterMs !== undefined) {
        timerRef.current = window.setTimeout(() => {
          timerRef.current = null;
          setStatus('idle');
        }, resetAfterMs);
      }
      return true;
    } catch {
      setStatus('failed');
      return false;
    }
  }, [clearTimer, resetAfterMs]);

  return {
    status,
    copied: status === 'copied',
    copy,
    reset,
  };
}
