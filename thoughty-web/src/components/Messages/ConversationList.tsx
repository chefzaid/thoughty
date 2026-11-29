import type { Conversation } from '../../services/api';
import type { TranslationFunction } from '../../types';
import type { Language } from '../../utils/translations';
import { pluralPhrase } from '../../utils/pluralPhrase';
import { useQuietMode } from '../QuietMode/quietMode';
import ConversationAvatar from './ConversationAvatar';
import { conversationTitle } from './conversationTitle';

interface ConversationListProps {
  readonly conversations: readonly Conversation[];
  readonly selectedId: number | null;
  readonly language: Language;
  readonly onSelect: (id: number) => void;
  /** What the list is, when it is not the conversations (the message requests). */
  readonly label?: string;
  readonly t: TranslationFunction;
}

/**
 * The conversations, the most recent first: who with (a group by its name or members), the newest message, by
 * whom in a group, and when, and what is unread.
 */
export default function ConversationList({ conversations, selectedId, language, onSelect, label, t }: ConversationListProps) {
  const quiet = useQuietMode();
  const timeFormat = new Intl.DateTimeFormat(language, { dateStyle: 'medium', timeStyle: 'short' });
  return (
    <ul className="messages-conversations" aria-label={label}>
      {conversations.map((conversation) => {
        const last = conversation.lastMessage;
        const unread = conversation.unreadCount > 0;
        let preview = last?.body ?? '';
        if (last?.mine) preview = t('messagesFromYou', { text: last.body });
        else if (last && conversation.group) preview = t('groupMessageFrom', { username: last.sender.username, text: last.body });
        return (
          <li key={conversation.id}>
            <button
              type="button"
              className={`messages-conversation${unread ? ' unread' : ''}`}
              aria-current={conversation.id === selectedId ? 'true' : undefined}
              onClick={() => onSelect(conversation.id)}
            >
              <ConversationAvatar conversation={conversation} />
              <span className="messages-conversation-text">
                <span className="messages-conversation-name">{conversationTitle(conversation, language, t)}</span>
                {last && <span className="messages-conversation-preview privacy-text">{preview}</span>}
              </span>
              <span className="messages-conversation-meta">
                {last && <time dateTime={last.createdAt}>{timeFormat.format(new Date(last.createdAt))}</time>}
                {unread && (
                  <span className="messages-unread">
                    {quiet ? t('messagesUnreadQuiet') : pluralPhrase(t, 'messagesUnread', conversation.unreadCount, language)}
                  </span>
                )}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
