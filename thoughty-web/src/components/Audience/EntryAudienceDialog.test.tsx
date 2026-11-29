import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import EntryAudienceDialog from './EntryAudienceDialog';
import { createAudienceServices, en, withQueryClient } from './Audience.test-helpers';

const services = vi.hoisted(() => ({ current: {} as ReturnType<typeof createAudienceServices> }));

vi.mock('../../hooks/useAuthenticatedService', () => ({
  useAuthenticatedService: () => services.current,
}));

describe('EntryAudienceDialog', () => {
  beforeEach(() => {
    services.current = createAudienceServices();
  });

  it('shares a private entry with the people chosen at once', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(withQueryClient(
      <EntryAudienceDialog entry={{ id: 42, visibility: 'private' }} theme="light" language="en" t={en} onClose={onClose} />,
    ));
    expect(screen.queryByRole('button', { name: en('audienceMakePrivate') })).not.toBeInTheDocument();
    await user.click(await screen.findByRole('checkbox', { name: /Family/ }));
    await user.click(screen.getByRole('button', { name: en('audienceSave') }));
    expect(services.current.setEntryVisibility).toHaveBeenCalledWith(42, 'selected', { readerIds: [], listIds: [5] });
    await waitFor(() => expect(onClose).toHaveBeenCalled());
  });

  it('changes who an entry is shared with, keeps the dialog open on a refusal, and makes it private', async () => {
    const user = userEvent.setup();
    services.current.setEntryVisibility
      .mockResolvedValueOnce({ data: null, error: 'apiError_AUDIENCE_NOT_FOLLOWER' })
      .mockResolvedValue({ data: { success: true }, error: null });
    const onClose = vi.fn();
    render(withQueryClient(
      <EntryAudienceDialog entry={{ id: 42, visibility: 'selected' }} theme="dark" language="en" t={en} onClose={onClose} />,
    ));
    expect(await screen.findByRole('checkbox', { name: 'omar' })).toBeChecked();
    await user.click(screen.getByRole('button', { name: en('audienceSave') }));
    expect(await screen.findByRole('alert')).toHaveTextContent(en('apiError_AUDIENCE_NOT_FOLLOWER'));
    expect(onClose).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: en('audienceMakePrivate') }));
    await waitFor(() => expect(services.current.setEntryVisibility).toHaveBeenLastCalledWith(42, 'private'));
    expect(onClose).toHaveBeenCalled();
  });
});
