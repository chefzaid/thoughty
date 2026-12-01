import { useId, useState, type FormEvent } from 'react';

import type { SharedAiChat, SharedAiChatComment } from '../../services/api';
import type { TranslationFunction } from '../../types';
import { translationLanguage } from '../../utils/language';
import ConfirmModal from '../ConfirmModal/ConfirmModal';
import { COMMENT_MAX_LENGTH } from '../FeedPage/EntryComments';
import { FeedAvatar } from '../FeedPage/FeedAuthor';
import LocalDay from '../LocalDay/LocalDay';
import '../FeedPage/EntryComments.css';

interface SharedAiChatCommentsProps {
  readonly chat: SharedAiChat;
  readonly theme: 'light' | 'dark';
  readonly actionError: string | null;
  readonly onPost: (content: string) => Promise<boolean>;
  readonly onDelete: (comment: SharedAiChatComment) => void;
  readonly t: TranslationFunction;
}

/**
 * The comments on a shared AI chat, oldest first, and a field to add one under the entry's comment policy (or why
 * the reader cannot). A comment's writer, and the writer who shared the chat, may delete it, once confirmed.
 */
function SharedAiChatComments({ chat, theme, actionError, onPost, onDelete, t }: SharedAiChatCommentsProps) {
  const headingId = useId();
  const inputId = useId();
  const [draft, setDraft] = useState('');
  const [posting, setPosting] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<SharedAiChatComment | null>(null);
  const language = translationLanguage(t);
  let closedNote: string | null = null;
  if (!chat.canComment) {
    closedNote = chat.commentPolicy === 'closed'
      ? t('commentsClosedNote')
      : t('commentsFollowersOnlyNote', { username: chat.author.username });
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const content = draft.trim();
    if (!content || posting) return;
    setPosting(true);
    const posted = await onPost(content);
    setPosting(false);
    if (posted) setDraft('');
  };

  return (
    <section className="feed-comments" aria-labelledby={headingId}>
      <h3 id={headingId} className="text-sm font-semibold">{t('aiChatSharedComments')}</h3>
      {chat.comments.length === 0 && <p className="feed-comments-note">{t('commentsEmpty')}</p>}
      {chat.comments.length > 0 && (
        <ol className="feed-comment-list">
          {chat.comments.map((comment) => (
            <li key={comment.id} className="feed-comment">
              <FeedAvatar author={comment.author} />
              <div className="feed-comment-body">
                <p className="feed-comment-meta">
                  <strong>{comment.author.username}</strong>
                  <LocalDay instant={comment.createdAt} language={language} />
                </p>
                <p className="feed-comment-text">{comment.content}</p>
              </div>
              {comment.canDelete && (
                <button
                  type="button"
                  className="feed-comment-delete"
                  aria-label={t('deleteCommentBy', { username: comment.author.username })}
                  title={t('deleteComment')}
                  onClick={() => setPendingDelete(comment)}
                >
                  <span className="codicon codicon-trash" aria-hidden="true" />
                </button>
              )}
            </li>
          ))}
        </ol>
      )}
      {actionError && <p className="feed-comments-note error" role="alert">{t(actionError)}</p>}
      {closedNote && <p className="feed-comments-note">{closedNote}</p>}
      {!closedNote && (
        <form className="feed-comment-form" onSubmit={(event) => void submit(event)}>
          <label htmlFor={inputId} className="sr-only">{t('writeComment')}</label>
          <textarea
            id={inputId}
            value={draft}
            maxLength={COMMENT_MAX_LENGTH}
            rows={2}
            placeholder={t('writeComment')}
            onChange={(event) => setDraft(event.target.value)}
          />
          <button type="submit" disabled={posting || draft.trim().length === 0}>
            <span className="codicon codicon-send" aria-hidden="true" />
            {t('postComment')}
          </button>
        </form>
      )}
      <ConfirmModal
        isOpen={pendingDelete !== null}
        onClose={() => setPendingDelete(null)}
        onConfirm={() => {
          const comment = pendingDelete;
          setPendingDelete(null);
          if (comment) onDelete(comment);
        }}
        title={t('deleteComment')}
        message={t('deleteCommentConfirm')}
        theme={theme}
        t={t}
      />
    </section>
  );
}

export default SharedAiChatComments;
