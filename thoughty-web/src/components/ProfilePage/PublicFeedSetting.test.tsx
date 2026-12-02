import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getTranslation } from '../../utils/translations';
import { FeedParticipationContext } from '../FeedParticipation/feedParticipation';
import PublicFeedSetting from './PublicFeedSetting';

const fetchFeedParticipation = vi.fn();
const setFeedParticipation = vi.fn();
const feedService = { fetchFeedParticipation, setFeedParticipation };
const update = vi.fn();

vi.mock('../../hooks/useFeedService', () => ({
  useFeedService: () => feedService,
}));

const state = (enabled: boolean, madePrivate = 0) => ({ data: { enabled, madePrivate }, error: null });

const renderSetting = (language: 'en' | 'fr' = 'en') =>
  render(
    <FeedParticipationContext.Provider value={{ enabled: true, update }}>
      <PublicFeedSetting isDark language={language} t={(key, params) => getTranslation(language, key, params)} />
    </FeedParticipationContext.Provider>,
  );

describe('PublicFeedSetting', () => {
  beforeEach(() => vi.clearAllMocks());

  it('is on until the writer turns it off, and asks first, saying what becomes private', async () => {
    fetchFeedParticipation.mockResolvedValue(state(true));
    setFeedParticipation.mockResolvedValue(state(false, 3));
    renderSetting();

    const toggle = await screen.findByRole('switch', { name: 'Share in the public feed' });
    expect(toggle).toHaveAttribute('aria-checked', 'true');
    expect(update).toHaveBeenCalledWith({ enabled: true, madePrivate: 0 });
    fireEvent.click(toggle);
    expect(screen.getByRole('alertdialog')).toHaveTextContent('Every public entry becomes private');
    expect(setFeedParticipation).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Stop sharing' }));

    await waitFor(() => expect(toggle).toHaveAttribute('aria-checked', 'false'));
    expect(setFeedParticipation).toHaveBeenCalledWith(false);
    expect(update).toHaveBeenLastCalledWith({ enabled: false, madePrivate: 3 });
    expect(screen.getByRole('status')).toHaveTextContent('3 public entries are now private.');
  });

  it('turns back on at once in French, and says when nothing became private', async () => {
    fetchFeedParticipation.mockResolvedValue(state(false));
    setFeedParticipation.mockResolvedValueOnce(state(true)).mockResolvedValueOnce(state(false));
    renderSetting('fr');

    const toggle = await screen.findByRole('switch', { name: 'Partager dans le fil public' });
    fireEvent.click(toggle);
    await waitFor(() => expect(toggle).toHaveAttribute('aria-checked', 'true'));
    expect(screen.getByRole('status')).toHaveTextContent('Vos entrées restent privées');

    fireEvent.click(toggle);
    fireEvent.click(screen.getByRole('button', { name: 'Ne plus partager' }));
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Partager dans le fil public est désactivé.'));
  });

  it('keeps it on when the question is cancelled', async () => {
    fetchFeedParticipation.mockResolvedValue(state(true));
    renderSetting();

    fireEvent.click(await screen.findByRole('switch', { name: 'Share in the public feed' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(setFeedParticipation).not.toHaveBeenCalled();
    expect(screen.getByRole('switch')).toHaveAttribute('aria-checked', 'true');
  });

  it('says when it cannot be loaded or saved', async () => {
    fetchFeedParticipation.mockResolvedValueOnce({ data: null, error: 'publicFeedLoadError' });
    const { unmount } = renderSetting();
    expect(await screen.findByRole('alert')).toHaveTextContent('Share in the public feed could not be loaded.');
    expect(screen.queryByRole('switch')).not.toBeInTheDocument();
    unmount();

    fetchFeedParticipation.mockResolvedValue(state(false));
    setFeedParticipation.mockResolvedValue({ data: null, error: 'publicFeedSaveError' });
    renderSetting();
    fireEvent.click(await screen.findByRole('switch'));
    expect(await screen.findByRole('alert')).toHaveTextContent('could not be changed');
    expect(screen.getByRole('switch')).toHaveAttribute('aria-checked', 'false');
  });

  it('ignores an answer that arrives once it is gone', async () => {
    let answer: (value: unknown) => void = () => undefined;
    fetchFeedParticipation.mockReturnValue(new Promise((resolve) => { answer = resolve; }));
    const { unmount } = renderSetting();
    unmount();
    answer(state(true));
    await Promise.resolve();
    expect(update).not.toHaveBeenCalled();
  });
});
