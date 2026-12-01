import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { SharedAiChatState } from '../../services/api';
import { getTranslation } from '../../utils/translations';
import AiChatShareBar from './AiChatShareBar';

const services = { fetchState: vi.fn(), share: vi.fn(), unshare: vi.fn() };

vi.mock('../../hooks/useAuthenticatedService', () => ({
  useAuthenticatedService: () => services,
}));

const state = (overrides: Partial<SharedAiChatState> = {}): SharedAiChatState => ({
  entryId: 42,
  sharedAt: null,
  messageCount: 0,
  upToDate: false,
  entryShared: true,
  ...overrides,
});
const shared = (overrides: Partial<SharedAiChatState> = {}) =>
  state({ sharedAt: '2026-11-30T09:00:00.000Z', messageCount: 2, upToDate: true, ...overrides });

function renderBar(messageCount = 2, language: 'en' | 'fr' = 'en') {
  const t = (key: string, params?: Record<string, string | number>) => getTranslation(language, key, params);
  const view = render(<AiChatShareBar entryId={42} messageCount={messageCount} theme="dark" t={t} />);
  return { ...view, rerenderWith: (count: number) => view.rerender(<AiChatShareBar entryId={42} messageCount={count} theme="dark" t={t} />) };
}

describe('AiChatShareBar', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    services.fetchState.mockResolvedValue({ data: state(), error: null });
  });

  it('shares the chat of a shared entry under it, and says since when', async () => {
    const user = userEvent.setup();
    services.share.mockResolvedValue({ data: shared(), error: null });
    renderBar();

    expect(await screen.findByText(/Readers of the entry see a read-only copy of this chat/)).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Share this chat' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Share under the entry' }));

    expect(services.share).toHaveBeenCalledWith(42);
    expect(screen.getByRole('status')).toHaveTextContent('Shared under the entry since November 30, 2026.');
    expect(screen.queryByRole('button', { name: 'Share under the entry' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Update shared copy' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Unshare' })).toBeInTheDocument();
  });

  it('waits for a first message, and for the entry to be shared', async () => {
    const { unmount } = renderBar(0);
    expect(await screen.findByRole('button', { name: 'Share under the entry' })).toBeDisabled();
    unmount();

    services.fetchState.mockResolvedValue({ data: state({ entryShared: false }), error: null });
    renderBar(2, 'fr');
    expect(await screen.findByText(/Rendez l’entrée publique, ou partagez-la avec des personnes choisies/)).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('offers to update a copy behind the chat, reading the state again after each message', async () => {
    const user = userEvent.setup();
    services.fetchState.mockResolvedValue({ data: shared(), error: null });
    const { rerenderWith } = renderBar(2);
    await screen.findByRole('button', { name: 'Unshare' });
    expect(services.fetchState).toHaveBeenCalledTimes(1);

    services.fetchState.mockResolvedValue({ data: shared({ upToDate: false }), error: null });
    rerenderWith(4);
    expect(await screen.findByText(/Messages sent since are not shared until you update the shared copy/)).toBeInTheDocument();
    expect(services.fetchState).toHaveBeenCalledTimes(2);

    services.share.mockResolvedValue({ data: shared({ messageCount: 4 }), error: null });
    await user.click(screen.getByRole('button', { name: 'Update shared copy' }));
    expect(services.share).toHaveBeenCalledWith(42);
    expect(screen.queryByRole('button', { name: 'Update shared copy' })).not.toBeInTheDocument();
  });

  it('says a shared copy is hidden while the entry is private', async () => {
    services.fetchState.mockResolvedValue({ data: shared({ entryShared: false, upToDate: false }), error: null });
    renderBar();

    expect(await screen.findByRole('status')).toHaveTextContent('Hidden from readers while the entry is private.');
    expect(screen.queryByRole('button', { name: 'Update shared copy' })).not.toBeInTheDocument();
  });

  it('unshares only once confirmed, saying the likes and comments go with it', async () => {
    const user = userEvent.setup();
    services.fetchState.mockResolvedValue({ data: shared(), error: null });
    services.unshare.mockResolvedValue({ data: state(), error: null });
    renderBar();

    await user.click(await screen.findByRole('button', { name: 'Unshare' }));
    let confirm = screen.getByRole('alertdialog', { name: 'Unshare this AI chat?' });
    expect(confirm).toHaveTextContent('its likes and comments are removed for good');
    await user.click(within(confirm).getByRole('button', { name: 'Cancel' }));
    expect(services.unshare).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Unshare' }));
    confirm = screen.getByRole('alertdialog');
    await user.click(within(confirm).getByRole('button', { name: 'Unshare' }));
    expect(services.unshare).toHaveBeenCalledWith(42);
    expect(screen.getByRole('button', { name: 'Share under the entry' })).toBeInTheDocument();
  });

  it('says why sharing failed, and when the state cannot be read', async () => {
    const user = userEvent.setup();
    services.share.mockResolvedValue({ data: null, error: 'apiError_SHARING_RESTRICTED' });
    const { unmount } = renderBar();
    await user.click(await screen.findByRole('button', { name: 'Share under the entry' }));
    expect(screen.getByRole('alert')).toHaveTextContent(getTranslation('en', 'apiError_SHARING_RESTRICTED'));
    unmount();

    services.fetchState.mockResolvedValue({ data: null, error: 'aiChatShareLoadError' });
    renderBar();
    expect(await screen.findByRole('alert')).toHaveTextContent('Whether this chat is shared could not be checked.');
  });
});
