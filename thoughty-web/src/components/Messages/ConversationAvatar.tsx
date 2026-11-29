import type { Conversation } from '../../services/api';
import { FeedAvatar } from '../FeedPage/FeedAuthor';

/** A conversation's picture: the other writer's avatar one-to-one, a group sign for a group. */
export default function ConversationAvatar({ conversation }: { readonly conversation: Pick<Conversation, 'writer'> }) {
  if (conversation.writer) return <FeedAvatar author={conversation.writer} />;
  return (
    <div className="feed-avatar messages-group-avatar" aria-hidden="true">
      <span className="codicon codicon-organization" />
    </div>
  );
}
