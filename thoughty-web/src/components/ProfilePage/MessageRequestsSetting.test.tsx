import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getTranslation } from '../../utils/translations';
import MessageRequestsSetting from './MessageRequestsSetting';

const requestSetting = vi.fn();
const setRequestSetting = vi.fn();
const service = { requestSetting, setRequestSetting };

vi.mock('../../hooks/useAuthenticatedService', () => ({
  useAuthenticatedService: () => service,
}));

const renderSetting = (language: 'en' | 'fr' = 'en') =>
  render(<MessageRequestsSetting t={(key, params) => getTranslation(language, key, params)} />);

describe('MessageRequestsSetting', () => {
  beforeEach(() => vi.clearAllMocks());

  it('is off until the writer turns it on, and saves it at once', async () => {
    requestSetting.mockResolvedValue({ data: { enabled: false }, error: null });
    setRequestSetting.mockResolvedValue({ data: { enabled: true }, error: null });
    renderSetting();

    const toggle = await screen.findByRole('switch', { name: "Accept message requests from writers I don't follow back" });
    expect(toggle).toHaveAttribute('aria-checked', 'false');
    fireEvent.click(toggle);

    await waitFor(() => expect(toggle).toHaveAttribute('aria-checked', 'true'));
    expect(setRequestSetting).toHaveBeenCalledWith(true);
    expect(screen.getByRole('status')).toHaveTextContent('Message requests are on.');
  });

  it('turns it off in French, saying the waiting requests stay', async () => {
    requestSetting.mockResolvedValue({ data: { enabled: true }, error: null });
    setRequestSetting.mockResolvedValue({ data: { enabled: false }, error: null });
    renderSetting('fr');

    fireEvent.click(await screen.findByRole('switch', { name: /Accepter les demandes de message/ }));

    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Les demandes déjà en attente restent'));
    expect(setRequestSetting).toHaveBeenCalledWith(false);
  });

  it('says when it cannot be loaded or saved, keeping the switch as it was', async () => {
    requestSetting.mockResolvedValueOnce({ data: null, error: 'messageRequestsSettingLoadError' });
    const { unmount } = renderSetting();
    expect(await screen.findByRole('alert')).toHaveTextContent('Message requests could not be loaded.');
    expect(screen.queryByRole('switch')).not.toBeInTheDocument();
    unmount();

    requestSetting.mockResolvedValue({ data: { enabled: false }, error: null });
    setRequestSetting.mockResolvedValue({ data: null, error: 'messageRequestsSettingSaveError' });
    renderSetting();
    fireEvent.click(await screen.findByRole('switch'));
    expect(await screen.findByRole('alert')).toHaveTextContent('Message requests could not be changed.');
    expect(screen.getByRole('switch')).toHaveAttribute('aria-checked', 'false');
  });
});
