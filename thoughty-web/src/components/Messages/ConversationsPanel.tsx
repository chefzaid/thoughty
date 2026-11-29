import { useId, useRef, useState, type KeyboardEvent } from 'react';

import type { Conversation } from '../../services/api';
import type { TranslationFunction } from '../../types';
import type { Language } from '../../utils/translations';
import { pluralPhrase } from '../../utils/pluralPhrase';
import ConversationList from './ConversationList';
import { useMessageRequests } from './useMessageRequests';
import { useConversations } from './useMessages';

type Tab = 'conversations' | 'requests';

interface ConversationsPanelProps {
  readonly selectedId: number | null;
  readonly language: Language;
  readonly onSelect: (id: number) => void;
  readonly t: TranslationFunction;
}

/**
 * The reader's conversations, the most recent first, and, once a message request waits for them, a **Requests**
 * tab beside them with how many wait: requests stay out of the conversations until accepted.
 */
export default function ConversationsPanel({ selectedId, language, onSelect, t }: ConversationsPanelProps) {
  const { list } = useConversations();
  const requests = useMessageRequests();
  const [tab, setTab] = useState<Tab>('conversations');
  const tabRefs = useRef<Partial<Record<Tab, HTMLButtonElement | null>>>({});
  const id = useId();
  const waiting = requests.data?.conversations ?? [];
  // The tabs show while a request waits, and stay while the reader is on Requests
  const showTabs = waiting.length > 0 || tab === 'requests';
  const shown: Tab = showTabs ? tab : 'conversations';

  const moveFocus = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    event.preventDefault();
    const next: Tab = shown === 'conversations' ? 'requests' : 'conversations';
    setTab(next);
    tabRefs.current[next]?.focus();
  };

  const tabButton = (value: Tab, label: string) => (
    <button
      type="button"
      role="tab"
      id={`${id}-${value}-tab`}
      ref={(element) => {
        tabRefs.current[value] = element;
      }}
      aria-selected={shown === value}
      aria-controls={`${id}-${value}-panel`}
      tabIndex={shown === value ? 0 : -1}
      onClick={() => setTab(value)}
    >
      {label}
    </button>
  );

  const conversations = list.data?.conversations ?? [];
  const listOf = (items: readonly Conversation[], label?: string) => (
    <ConversationList
      conversations={items}
      selectedId={selectedId}
      language={language}
      onSelect={onSelect}
      label={label}
      t={t}
    />
  );
  const content = shown === 'conversations' ? (
    <>
      {list.isError && <p className="messages-error" role="alert">{t(list.error.message)}</p>}
      {list.data && conversations.length === 0 && <p className="messages-note">{t('messagesConversationsEmpty')}</p>}
      {conversations.length > 0 && listOf(conversations)}
    </>
  ) : (
    <>
      {requests.isError && <p className="messages-error" role="alert">{t(requests.error.message)}</p>}
      {requests.data && waiting.length === 0 && <p className="messages-note">{t('messageRequestsEmpty')}</p>}
      {waiting.length > 0 && listOf(waiting, t('messageRequestListLabel'))}
    </>
  );

  return (
    <section className="messages-panel" aria-labelledby={`${id}-heading`}>
      <h2 id={`${id}-heading`}>{t('messagesConversationsTitle')}</h2>
      {showTabs ? (
        <>
          <div role="tablist" aria-label={t('messageRequestsTabs')} className="messages-tabs" onKeyDown={moveFocus}>
            {tabButton('conversations', t('messagesConversationsTitle'))}
            {tabButton(
              'requests',
              waiting.length > 0 ? pluralPhrase(t, 'messageRequestsTabCount', waiting.length, language) : t('messageRequestsTab'),
            )}
          </div>
          <div role="tabpanel" id={`${id}-${shown}-panel`} aria-labelledby={`${id}-${shown}-tab`}>
            {content}
          </div>
        </>
      ) : content}
    </section>
  );
}
