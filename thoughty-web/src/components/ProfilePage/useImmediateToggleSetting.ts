import { useCallback, useEffect, useRef, useState } from 'react';

interface ImmediateToggleSettingOptions<TState> {
  /** Loads the current state; resolve `null` (or reject) to report a load error. */
  readonly load: () => Promise<TState | null>;
  /** Optional side-effect run once a non-null initial state loads (skipped if unmounted). */
  readonly onLoaded?: (loaded: TState) => void;
}

/**
 * Shared load/save/error/live-notice state for Profile switches that persist immediately on toggle
 * (outside the main Profile form), with unmount cancellation.
 */
export function useImmediateToggleSetting<TState>({ load, onLoaded }: ImmediateToggleSettingOptions<TState>) {
  const [state, setState] = useState<TState | null>(null);
  const stateRef = useRef<TState | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    void load()
      .then((loaded) => {
        if (!active) return;
        stateRef.current = loaded;
        setState(loaded);
        setLoadError(loaded === null);
        if (loaded !== null) onLoaded?.(loaded);
      })
      .catch(() => {
        if (active) setLoadError(true);
      });
    return () => {
      active = false;
    };
  }, [load, onLoaded]);

  const commit = useCallback(async <TResult,>(
    request: () => Promise<TResult | null>,
    onSuccess: (result: TResult, previous: TState | null) => { nextState: TState; notice: string },
  ) => {
    setSaving(true);
    setSaveError(false);
    const result = await request();
    setSaving(false);
    if (result === null) {
      setSaveError(true);
      return;
    }
    const outcome = onSuccess(result, stateRef.current);
    stateRef.current = outcome.nextState;
    setState(outcome.nextState);
    setNotice(outcome.notice);
  }, []);

  return { state, loadError, saving, saveError, notice, commit };
}
