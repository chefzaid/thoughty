import { useEffect, useRef, useState } from 'react';

import type { ChatMessage, Conversation } from '../../services/api';
import type { TranslationFunction } from '../../types';
import type { Language } from '../../utils/translations';
import ConfirmModal from '../ConfirmModal/ConfirmModal';
import LoadingSpinner from '../LoadingSpinner/LoadingSpinner';
import ConversationAvatar from './ConversationAvatar';
import { conversationTitle } from './conversationTitle';
import GroupDetails from './GroupDetails';
import MessageBubble from './MessageBubble';
import MessageComposer from './MessageComposer';
import MessageRequestActions from './MessageRequestActions';
import { useConversationThread } from './useMessages';

/** What the reader asked to delete for themselves: one message, or the whole conversation. */
type PendingDeletion = { readonly message: ChatMessage } | 'conversation' | null;

interface ConversationViewProps {
  readonly conversationId: number;
  readonly language: Language;
  /** Back to the conversations, where the list and the conversation do not fit side by side. */
  readonly onBack: () => void;
  readonly theme: 'light' | 'dark';
  readonly t: TranslationFunction;
}

/**
 * One conversation: who it is with (a group by its name or members, with its members and actions), its messages
 * oldest first (earlier ones on request, each by its writer in a group), the field to answer in, and deleting a
 * message or the whole conversation for the reader, once confirmed. A deleted or left conversation goes back to
 * the list. A message request shows what it waits for instead of the composer: its writer's answer to the
 * reader who sent it, or the reader's own (see MessageRequestActions).
 */
export default function ConversationView({ conversationId, language, onBack, theme, t }: ConversationViewProps) {
  const { thread, messages, hasMore, loadingEarlier, loadEarlier, send, deleteMessage, deleteConversation } =
    useConversationThread(conversationId);
  const [pending, setPending] = useState<PendingDeletion>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const newestId = messages.at(-1)?.id;
  const timeFormat = new Intl.DateTimeFormat(language, { dateStyle: 'medium', timeStyle: 'short' });

  // A new message, sent or received, scrolls into view
  useEffect(() => {
    const log = logRef.current;
    if (log && newestId !== undefined) log.scrollTop = log.scrollHeight;
  }, [newestId]);

  if (thread.isPending) return <LoadingSpinner />;
  if (!thread.data) {
    return <p className="messages-error" role="alert">{t(thread.error?.message ?? 'messagesLoadError')}</p>;
  }

  const confirmDeletion = async () => {
    const target = pending;
    setPending(null);
    setDeleteError(null);
    if (target === null) return;
    if (target === 'conversation') {
      const error = await deleteConversation();
      if (error) setDeleteError(error);
      else onBack();
      return;
    }
    setDeleteError(await deleteMessage(target.message.id));
  };

  const { conversation } = thread.data;
  const { group, canWrite, request, writer } = conversation;
  const requestToReader = request !== null && !request.sentByMe;
  const title = conversationTitle(conversation, language, t);
  const deletionMessage = group
    ? t(pending === 'conversation' ? 'groupConversationDeleteConfirm' : 'groupMessageDeleteConfirm')
    : t(pending === 'conversation' ? 'conversationDeleteConfirm' : 'messageDeleteConfirm', { username: title });
  return (
    <section
      className="messages-thread"
      aria-label={group ? t('groupThreadLabel', { name: title }) : t('messagesThreadLabel', { username: title })}
    >
      <header className="messages-thread-header">
        <button type="button" className="messages-back" onClick={onBack}>
          <span className="codicon codicon-arrow-left" aria-hidden="true" />
          {t('messagesBack')}
        </button>
        <ConversationAvatar conversation={conversation} />
        <h2>{title}</h2>
        {!requestToReader && (
          <button type="button" className="messages-delete-conversation" onClick={() => setPending('conversation')}>
            <span className="codicon codicon-trash" aria-hidden="true" />
            {t('conversationDelete')}
          </button>
        )}
      </header>
      {group && <GroupDetails conversationId={conversationId} group={group} onLeft={onBack} theme={theme} t={t} />}
      {deleteError && <p className="messages-error" role="alert">{t(deleteError)}</p>}
      {hasMore && (
        <button type="button" className="messages-earlier" disabled={loadingEarlier} onClick={() => void loadEarlier()}>
          {t('messagesEarlier')}
        </button>
      )}
      {messages.length === 0 ? (
        <p className="messages-note">{group ? t('groupThreadEmpty') : t('messagesThreadEmpty', { username: title })}</p>
      ) : (
        <div className="messages-log" ref={logRef} role="log" aria-live="polite">
          <ol>
            {messages.map((message) => (
              <MessageBubble
                key={message.id}
                message={message}
                showSender={group !== null && !message.mine}
                language={language}
                timeFormat={timeFormat}
                onDelete={(target) => setPending({ message: target })}
                t={t}
              />
            ))}
          </ol>
        </div>
      )}
      <ConversationFooter
        conversationId={conversationId}
        title={title}
        canWrite={canWrite}
        request={request}
        writer={writer}
        onSend={send}
        onBack={onBack}
        theme={theme}
        t={t}
      />
      <ConfirmModal
        isOpen={pending !== null}
        onClose={() => setPending(null)}
        onConfirm={() => void confirmDeletion()}
        title={t(pending === 'conversation' ? 'conversationDeleteTitle' : 'messageDeleteTitle')}
        message={deletionMessage}
        theme={theme}
        t={t}
      />
    </section>
  );
}

interface ConversationFooterProps extends Pick<Conversation, 'canWrite' | 'request' | 'writer'> {
  readonly conversationId: number;
  readonly title: string;
  readonly onSend: (body: string) => Promise<string | null>;
  readonly onBack: () => void;
  readonly theme: 'light' | 'dark';
  readonly t: TranslationFunction;
}

/** Under the messages: the composer, or why there is none, or the answers to a message request. */
function ConversationFooter({ conversationId, title, canWrite, request, writer, onSend, onBack, theme, t }: ConversationFooterProps) {
  if (request && !request.sentByMe && writer) {
    return <MessageRequestActions conversationId={conversationId} writer={writer} onGone={onBack} theme={theme} t={t} />;
  }
  if (canWrite) return <MessageComposer key={conversationId} username={title} onSend={onSend} t={t} />;
  return (
    <p className="messages-note" role="note">
      {request ? t('messageRequestSent', { username: title }) : t('messagesReadOnly')}
    </p>
  );
}
