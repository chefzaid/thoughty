import { useId, useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';

import { useAuthenticatedService } from '../../hooks/useAuthenticatedService';
import { useDialogFocus } from '../../hooks/useDialogFocus';
import { createMessagesService } from '../../services/api';
import type { TranslationFunction } from '../../types';
import { mutedTextClass } from '../../utils/tintedText';
import { MESSAGE_MAX_LENGTH } from './MessageComposer';
import { CONVERSATIONS_QUERY_KEY } from './useMessages';

interface WriteToWriterDialogProps {
  readonly writer: { readonly id: number; readonly username: string };
  readonly isDark: boolean;
  readonly onClose: () => void;
  readonly t: TranslationFunction;
}

/**
 * "Write to …" from a writer's menu in the feed: one message, sent in the conversation when the two follow each
 * other, otherwise as a message request (which the dialog says), then the conversation opens. A writer who cannot
 * get it answers the same whatever the reason.
 */
export default function WriteToWriterDialog({ writer, isDark, onClose, t }: WriteToWriterDialogProps) {
  const service = useAuthenticatedService(createMessagesService);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const dialogRef = useRef<HTMLFormElement>(null);
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const titleId = useId();
  const ruleId = useId();
  const fieldId = useId();
  const errorId = useId();
  const { username } = writer;

  useDialogFocus({ isOpen: true, dialogRef, initialFocusRef: fieldRef, onClose });

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (sending) return;
    const body = text.trim();
    if (!body) {
      setError(t('writeToWriterEmpty'));
      return;
    }
    setSending(true);
    setError('');
    const result = await service.writeTo(writer.id, body);
    if (!result.data) {
      setSending(false);
      const reason = result.error ?? 'messageSendError';
      setError(reason === 'apiError_USER_NOT_FOUND' ? t('writeToWriterUnavailable', { username }) : t(reason));
      return;
    }
    void queryClient.invalidateQueries({ queryKey: CONVERSATIONS_QUERY_KEY });
    onClose();
    navigate(`/messages?conversation=${result.data.id}`);
  };

  const panelClass = isDark ? 'border-gray-700 bg-gray-800 text-gray-100' : 'border-gray-200 bg-white text-gray-900';
  const lineClass = isDark ? 'border-gray-700' : 'border-gray-200';
  const secondaryButtonClass = isDark ? 'border-gray-600 text-gray-200 hover:bg-gray-700' : 'border-gray-300 text-gray-700 hover:bg-gray-100';
  const fieldClass = isDark ? 'border-gray-600 bg-gray-900' : 'border-gray-300 bg-white';
  const errorClass = isDark ? 'text-red-300' : 'text-red-700';

  // Portaled to the body, so no transformed ancestor in the feed confines the overlay.
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop: a pointer target only; keyboard users close with Escape or Cancel. */}
      <button type="button" className="absolute inset-0 cursor-default bg-black/60" onClick={onClose} aria-hidden="true" tabIndex={-1} />
      <form
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={ruleId}
        onSubmit={(event) => void submit(event)}
        noValidate
        className={`relative z-10 m-0 flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-lg border p-0 shadow-2xl ${panelClass}`}
      >
        <header className={`border-b px-5 py-4 ${lineClass}`}>
          <h3 id={titleId} className="text-lg font-semibold">{t('writeToWriterTitle', { username })}</h3>
          <p id={ruleId} className={`mt-2 text-sm ${mutedTextClass(isDark)}`}>{t('writeToWriterRule', { username })}</p>
        </header>
        <div className="space-y-1 overflow-y-auto px-5 py-4 text-sm">
          <label htmlFor={fieldId} className="block font-medium">{t('writeToWriterMessage')}</label>
          <textarea
            ref={fieldRef}
            id={fieldId}
            value={text}
            rows={4}
            maxLength={MESSAGE_MAX_LENGTH}
            placeholder={t('writeToWriterPlaceholder')}
            aria-describedby={error ? errorId : undefined}
            onChange={(event) => {
              setText(event.target.value);
              setError('');
            }}
            className={`w-full rounded-lg border px-3 py-2 ${fieldClass}`}
          />
          {error && <p id={errorId} role="alert" className={errorClass}>{error}</p>}
        </div>
        <footer className={`flex justify-end gap-3 border-t px-5 py-4 ${lineClass}`}>
          <button
            type="button"
            onClick={onClose}
            className={`rounded border px-4 py-2 text-sm transition-colors ${secondaryButtonClass}`}
          >
            {t('cancel')}
          </button>
          <button
            type="submit"
            aria-disabled={sending}
            className="rounded bg-sky-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-sky-800 aria-disabled:cursor-wait aria-disabled:opacity-60"
          >
            {sending ? t('writeToWriterSending') : t('writeToWriterSend')}
          </button>
        </footer>
      </form>
    </div>,
    document.body,
  );
}
