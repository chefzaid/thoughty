import { describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import AiChatModal from './AiChatModal';
import { DiaryAiContext } from '../DiaryAi/diaryAiScope';
import { withFeatureFlags } from '../../test/featureFlags';
import { getTranslation } from '../../utils/translations';
import type { Entry } from '../../types';

const services = {
  fetchState: vi.fn().mockResolvedValue({
    data: { entryId: 4, sharedAt: null, messageCount: 0, upToDate: false, entryShared: true },
    error: null,
  }),
};

vi.mock('../../hooks/useAuthenticatedService', () => ({
  useAuthenticatedService: () => services,
}));

const entry: Entry = { id: 4, content: 'A walk at night', date: '2025-01-15', tags: [], visibility: 'public', diary_id: 1 };
const t = (key: string) => getTranslation('en', key);
const diaries = [{ id: 1, aiMode: 'on' as const }, { id: 2, aiMode: 'local' as const }];

function renderChat({ shareable = true, publicSharing = true, chatEntry = entry } = {}) {
  const Flags = withFeatureFlags({ publicSharing });
  const onLoadHistory = vi.fn().mockResolvedValue([{ role: 'user', content: 'Why at night?' }]);
  render(
    <Flags>
      <DiaryAiContext.Provider value={diaries}>
        <AiChatModal entry={chatEntry} isOpen onClose={vi.fn()} onSend={vi.fn()} onLoadHistory={onLoadHistory} shareable={shareable} t={t} />
      </DiaryAiContext.Provider>
    </Flags>,
  );
}

describe('AiChatModal sharing the chat under the entry', () => {
  it('offers to share the chat once its history is loaded', async () => {
    renderChat();

    expect(await screen.findByRole('button', { name: 'Share under the entry' })).toBeEnabled();
    expect(services.fetchState).toHaveBeenCalledWith(4);
  });

  it('offers nothing outside the signed-in app, with public sharing off, or for a chat kept in this browser', async () => {
    for (const options of [{ shareable: false }, { publicSharing: false }, { chatEntry: { ...entry, diary_id: 2 } }]) {
      renderChat(options);
      await screen.findByText('Why at night?');
      expect(screen.queryByRole('region', { name: 'Share this chat' })).not.toBeInTheDocument();
      cleanup();
    }
  });
});
