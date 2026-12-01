import { useState } from 'react';

import type { TranslationFunction } from '../../types';
import SharedAiChatDialog from './SharedAiChatDialog';

interface SharedAiChatButtonProps {
  readonly entryId: number;
  /** The entry's writer, who shared the chat. */
  readonly username: string;
  readonly currentUserId: number | undefined;
  readonly theme: 'light' | 'dark';
  /** Whether the chat starts open, as from a notification about it. */
  readonly initiallyOpen?: boolean;
  readonly t: TranslationFunction;
}

/** **AI chat shared** in a feed entry's actions: opens the read-only copy of the chat its writer shared under it. */
export default function SharedAiChatButton({ entryId, username, currentUserId, theme, initiallyOpen = false, t }: SharedAiChatButtonProps) {
  const [open, setOpen] = useState(initiallyOpen);

  return (
    <>
      <button
        type="button"
        className="feed-entry-action"
        aria-label={t('aiChatSharedTitle', { username })}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <span className="codicon codicon-sparkle" aria-hidden="true" />
        {t('aiChatSharedButton')}
      </button>
      {open && (
        <SharedAiChatDialog
          entryId={entryId}
          username={username}
          currentUserId={currentUserId}
          theme={theme}
          onClose={() => setOpen(false)}
          t={t}
        />
      )}
    </>
  );
}
