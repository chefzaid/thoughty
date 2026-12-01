import { useEffect, useId, useState } from 'react';

import { useAuthenticatedService } from '../../hooks/useAuthenticatedService';
import { createSharedAiChatService, type SharedAiChatState } from '../../services/api';
import type { TranslationFunction } from '../../types';
import { longDayName } from '../../utils/calendarNames';
import { writersDayOf } from '../../utils/entryDate';
import { translationLanguage } from '../../utils/language';
import { mutedTextClass } from '../../utils/tintedText';
import ConfirmModal from '../ConfirmModal/ConfirmModal';

interface AiChatShareBarProps {
  readonly entryId: number;
  /** How many messages the chat holds now: a new one is read again, to tell whether the shared copy fell behind. */
  readonly messageCount: number;
  readonly theme: 'light' | 'dark';
  readonly t: TranslationFunction;
}

/**
 * In the AI chat of an entry, sharing it under the entry: **Share under the entry** while the entry is shared (public
 * or with selected people) and the chat has a message; once shared, since when, whether readers see it (not while the
 * entry is private), **Update shared copy** when messages came since, and **Unshare**, which asks first since the
 * copy's likes and comments go with it.
 */
export default function AiChatShareBar({ entryId, messageCount, theme, t }: AiChatShareBarProps) {
  const service = useAuthenticatedService(createSharedAiChatService);
  const [state, setState] = useState<SharedAiChatState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const headingId = useId();
  const isDark = theme !== 'light';

  useEffect(() => {
    let active = true;
    void service.fetchState(entryId).then((result) => {
      if (!active) return;
      setState(result.data);
      setError(result.data ? null : result.error);
    });
    return () => {
      active = false;
    };
  }, [entryId, messageCount, service]);

  const run = async (action: 'share' | 'unshare') => {
    setBusy(true);
    setError(null);
    const result = await service[action](entryId);
    setBusy(false);
    if (result.data) setState(result.data);
    else setError(result.error);
  };

  if (!state) {
    return error ? <p className="mt-2 text-xs" role="alert">{t(error)}</p> : null;
  }

  const buttonClass = `rounded-lg px-3 py-1.5 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
    isDark ? 'bg-gray-700 text-gray-100 hover:bg-gray-600' : 'bg-white text-gray-800 ring-1 ring-gray-300 hover:bg-gray-100'
  }`;
  const shared = state.sharedAt !== null;
  const notes: string[] = [];
  if (shared && state.sharedAt) {
    notes.push(t('aiChatSharedSince', { date: longDayName(writersDayOf(state.sharedAt), translationLanguage(t)) }));
    if (!state.entryShared) notes.push(t('aiChatSharedHidden'));
    else if (!state.upToDate) notes.push(t('aiChatShareBehind'));
  } else {
    notes.push(t(state.entryShared ? 'aiChatShareHint' : 'aiChatSharePrivateHint'));
  }

  return (
    <section className="mt-2 flex flex-wrap items-center gap-2 text-xs" aria-labelledby={headingId}>
      <h4 id={headingId} className="sr-only">{t('aiChatShareSection')}</h4>
      <p className={`w-full ${mutedTextClass(isDark)}`} role="status">{notes.join(' ')}</p>
      {!shared && state.entryShared && (
        <button type="button" className={buttonClass} disabled={busy || messageCount === 0} onClick={() => void run('share')}>
          <span className="codicon codicon-sparkle mr-1" aria-hidden="true" />
          {t('aiChatShare')}
        </button>
      )}
      {shared && state.entryShared && !state.upToDate && (
        <button type="button" className={buttonClass} disabled={busy} onClick={() => void run('share')}>
          {t('aiChatShareUpdate')}
        </button>
      )}
      {shared && (
        <button type="button" className={buttonClass} disabled={busy} onClick={() => setConfirming(true)}>
          {t('aiChatUnshare')}
        </button>
      )}
      {error && <p className="w-full" role="alert">{t(error)}</p>}
      <ConfirmModal
        isOpen={confirming}
        onClose={() => setConfirming(false)}
        onConfirm={() => {
          setConfirming(false);
          void run('unshare');
        }}
        title={t('aiChatUnshareTitle')}
        message={t('aiChatUnshareMessage')}
        confirmLabel={t('aiChatUnshare')}
        theme={theme}
        t={t}
      />
    </section>
  );
}
