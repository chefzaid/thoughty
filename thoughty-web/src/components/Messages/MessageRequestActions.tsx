import { useState } from 'react';

import type { TranslationFunction } from '../../types';
import ConfirmModal from '../ConfirmModal/ConfirmModal';
import { useMessageRequestActions } from './useMessageRequests';

interface MessageRequestActionsProps {
  readonly conversationId: number;
  readonly writer: { readonly id: number; readonly username: string };
  /** Back to the list, once the request has left the reader's Messages. */
  readonly onGone: () => void;
  readonly theme: 'light' | 'dark';
  readonly t: TranslationFunction;
}

type Pending = 'decline' | 'block' | null;

/**
 * In place of the composer, for a message request sent to the reader: what it is, and **Accept**, **Decline** or
 * **Block**, the last two once confirmed. Accepting opens the composer; the others go back to the list.
 */
export default function MessageRequestActions({ conversationId, writer, onGone, theme, t }: MessageRequestActionsProps) {
  const { accept, decline, block } = useMessageRequestActions(conversationId);
  const [pending, setPending] = useState<Pending>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const username = writer.username;

  const run = async (action: () => Promise<string | null>, leaves: boolean) => {
    setPending(null);
    setBusy(true);
    setError(null);
    const failure = await action();
    setBusy(false);
    if (failure) setError(failure);
    else if (leaves) onGone();
  };

  return (
    <div className="messages-request">
      <p className="messages-note" role="note">{t('messageRequestReceived', { username })}</p>
      <div className="messages-request-actions">
        <button type="button" className="messages-request-accept" disabled={busy} onClick={() => void run(accept, false)}>
          <span className="codicon codicon-check" aria-hidden="true" />
          {t('messageRequestAccept')}
        </button>
        <button type="button" disabled={busy} onClick={() => setPending('decline')}>
          <span className="codicon codicon-close" aria-hidden="true" />
          {t('messageRequestDecline')}
        </button>
        <button type="button" className="danger" disabled={busy} onClick={() => setPending('block')}>
          <span className="codicon codicon-circle-slash" aria-hidden="true" />
          {t('messageRequestBlock', { username })}
        </button>
      </div>
      {error && <p className="messages-error" role="alert">{t(error)}</p>}
      <ConfirmModal
        isOpen={pending !== null}
        onClose={() => setPending(null)}
        onConfirm={() => void run(pending === 'block' ? () => block(writer.id) : decline, true)}
        title={t(pending === 'block' ? 'messageRequestBlockTitle' : 'messageRequestDeclineTitle', { username })}
        message={t(pending === 'block' ? 'messageRequestBlockMessage' : 'messageRequestDeclineMessage', { username })}
        confirmLabel={t(pending === 'block' ? 'messageRequestBlock' : 'messageRequestDecline', { username })}
        theme={theme}
        t={t}
      />
    </div>
  );
}
