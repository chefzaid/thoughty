import { useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

import { useAuthenticatedService } from '../../hooks/useAuthenticatedService';
import { useDialogFocus } from '../../hooks/useDialogFocus';
import { createSharedAiChatService } from '../../services/api';
import type { TranslationFunction } from '../../types';
import { longDayName } from '../../utils/calendarNames';
import { writersDayOf } from '../../utils/entryDate';
import { translationLanguage } from '../../utils/language';
import { mutedTextClass } from '../../utils/tintedText';
import LikeButton from '../FeedPage/LikeButton';
import ReportEntryDialog from '../Moderation/ReportEntryDialog';
import SharedAiChatComments from './SharedAiChatComments';
import { useSharedAiChat } from './useSharedAiChat';
import '../FeedPage/FeedPage.css';

interface SharedAiChatDialogProps {
  readonly entryId: number;
  /** The entry's writer, who shared the chat: named before the chat is loaded. */
  readonly username: string;
  readonly currentUserId: number | undefined;
  readonly theme: 'light' | 'dark';
  readonly onClose: () => void;
  readonly t: TranslationFunction;
}

/**
 * The read-only copy of the AI chat a writer shared under an entry, in a modal dialog: its messages as shared, a like,
 * the comments, and **Report this AI chat** for another writer's. It follows the entry's audience: a chat unshared or
 * an entry made private while it is open shows as gone.
 */
export default function SharedAiChatDialog({ entryId, username, currentUserId, theme, onClose, t }: SharedAiChatDialogProps) {
  const service = useAuthenticatedService(createSharedAiChatService);
  const { chat, loading, loadError, actionError, post, remove } = useSharedAiChat(entryId, service);
  const [reporting, setReporting] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const isDark = theme !== 'light';
  const language = translationLanguage(t);
  const own = chat?.author.id === currentUserId;

  useDialogFocus({ isOpen: true, dialogRef, initialFocusRef: closeRef, onClose });

  const panelClass = isDark ? 'border-gray-700 bg-gray-800' : 'border-gray-200 bg-white';
  const lineClass = isDark ? 'border-gray-700' : 'border-gray-200';
  const aiBubbleClass = isDark ? 'bg-gray-700 text-gray-100' : 'bg-gray-100 text-gray-900';

  // Portaled to the body, so no transformed ancestor in the feed confines the overlay.
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop: a pointer target only; keyboard users close with Escape or the close button. */}
      <button type="button" className="absolute inset-0 cursor-default bg-black/60" onClick={onClose} aria-hidden="true" tabIndex={-1} />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`feed-page ${theme} relative z-10 flex max-h-[85vh] w-full max-w-2xl flex-col rounded-xl border shadow-2xl ${panelClass}`}
      >
        <div className={`flex items-center justify-between gap-3 border-b px-5 py-4 ${lineClass}`}>
          <h2 id={titleId} className="text-lg font-semibold">
            <span className="codicon codicon-sparkle mr-2" aria-hidden="true" />
            {t('aiChatSharedTitle', { username: chat?.author.username ?? username })}
          </h2>
          <button ref={closeRef} type="button" className="feed-entry-action" onClick={onClose} aria-label={t('closeDialog')} title={t('closeDialog')}>
            <span className="codicon codicon-close" aria-hidden="true" />
          </button>
        </div>
        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {loading && <p className={mutedTextClass(isDark)}>{t('loading')}</p>}
          {loadError && <p role="alert" className="feed-comments-note error">{t(loadError)}</p>}
          {chat && (
            <>
              <p className={`text-sm ${mutedTextClass(isDark)}`}>
                {t('aiChatSharedIntro', { username: chat.author.username, date: longDayName(writersDayOf(chat.sharedAt), language) })}
              </p>
              <ol className="space-y-3" aria-label={t('aiChatSharedButton')}>
                {chat.messages.map((message, index) => (
                  // A copy never changes once shared: a message's place is its identity
                  <li key={`${message.role}:${index}`} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${message.role === 'user' ? 'rounded-br-md bg-blue-700 text-white' : `rounded-bl-md ${aiBubbleClass}`}`}>
                      <p className="mb-1 text-xs font-semibold">{message.role === 'user' ? chat.author.username : t('aiChatSharedAi')}</p>
                      <p className="privacy-text whitespace-pre-wrap">{message.content}</p>
                    </div>
                  </li>
                ))}
              </ol>
              <div className="feed-entry-actions">
                <LikeButton
                  liked={chat.liked}
                  likeCount={chat.likeCount}
                  canLike={!own}
                  label={t('likeAiChatBy', { username: chat.author.username })}
                  onChange={(like) => service.setLike(entryId, like)}
                  t={t}
                />
                {!own && (
                  <button type="button" className="feed-entry-action" onClick={() => setReporting(true)}>
                    <span className="codicon codicon-report" aria-hidden="true" />
                    {t('reportAiChat')}
                  </button>
                )}
              </div>
              <SharedAiChatComments
                chat={chat}
                theme={theme}
                actionError={actionError}
                onPost={post}
                onDelete={(comment) => void remove(comment)}
                t={t}
              />
            </>
          )}
        </div>
      </div>
      {reporting && chat && (
        <ReportEntryDialog
          entryId={entryId}
          username={chat.author.username}
          subject="aiChat"
          isDark={isDark}
          onClose={() => setReporting(false)}
          t={t}
        />
      )}
    </div>,
    document.body,
  );
}
