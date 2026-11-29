import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import AudienceDialog from './AudienceDialog';
import { createAudienceServices, en, fr, withQueryClient } from './Audience.test-helpers';

const services = vi.hoisted(() => ({ current: {} as ReturnType<typeof createAudienceServices> }));

vi.mock('../../hooks/useAuthenticatedService', () => ({
  useAuthenticatedService: () => services.current,
}));

describe('AudienceDialog', () => {
  beforeEach(() => {
    services.current = createAudienceServices();
  });

  it('lists the writer’s lists and approved followers, and shares with those chosen', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockReturnValue(null);
    const onClose = vi.fn();
    render(withQueryClient(
      <AudienceDialog initial={{ readerIds: [], listIds: [] }} isDark={false} language="en" t={en} onSave={onSave} onClose={onClose} />,
    ));

    const dialog = screen.getByRole('dialog', { name: en('audienceDialogTitle') });
    expect(dialog).toHaveAccessibleDescription(en('audienceDialogRule'));
    expect(screen.getByRole('button', { name: en('cancel') })).toHaveFocus();
    const family = await screen.findByRole('checkbox', { name: /Family/ });
    expect(family.closest('label')).toHaveTextContent('2 people');
    expect(within(dialog).getAllByRole('checkbox').map((box) => box.closest('label')?.textContent)).toEqual([
      'Family2 people',
      'maya',
      'omar',
    ]);
    // A saved entry's readers are not read for a new choice
    expect(services.current.fetchEntryAudience).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: en('audienceSave') }));
    expect(screen.getByRole('alert')).toHaveTextContent(en('apiError_AUDIENCE_REQUIRED'));
    expect(onSave).not.toHaveBeenCalled();

    await user.click(family);
    await user.click(screen.getByRole('checkbox', { name: 'omar' }));
    await user.click(screen.getByRole('checkbox', { name: 'maya' }));
    await user.click(screen.getByRole('checkbox', { name: 'maya' }));
    await user.click(screen.getByRole('button', { name: en('audienceSave') }));
    expect(onSave).toHaveBeenCalledWith({ readerIds: [3], listIds: [5] });
    await waitFor(() => expect(onClose).toHaveBeenCalled());
  });

  it('opens on who a saved entry is shared with, says why it could not be saved, and offers to make it private', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockResolvedValue('apiError_AUDIENCE_NOT_FOLLOWER');
    const onMakePrivate = vi.fn();
    const onClose = vi.fn();
    render(withQueryClient(
      <AudienceDialog
        initial={null}
        entryId={42}
        isDark
        language="fr"
        t={fr}
        onSave={onSave}
        onMakePrivate={onMakePrivate}
        onClose={onClose}
      />,
    ));

    expect(await screen.findByRole('checkbox', { name: 'omar' })).toBeChecked();
    expect(services.current.fetchEntryAudience).toHaveBeenCalledWith(42);
    expect(screen.getByRole('checkbox', { name: /Family/ })).not.toBeChecked();
    expect(screen.getByRole('checkbox', { name: /Family/ }).closest('label')).toHaveTextContent('2 personnes');

    await user.click(screen.getByRole('button', { name: fr('audienceSave') }));
    expect(await screen.findByRole('alert')).toHaveTextContent(fr('apiError_AUDIENCE_NOT_FOLLOWER'));
    expect(onClose).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: fr('audienceMakePrivate') }));
    expect(onMakePrivate).toHaveBeenCalled();
    expect(onClose).toHaveBeenCalled();
  });

  it('keeps its submit from the form it opens from, such as the composer', async () => {
    const user = userEvent.setup();
    const composerSubmit = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
    render(withQueryClient(
      <form onSubmit={composerSubmit}>
        <AudienceDialog initial={{ readerIds: [2], listIds: [] }} isDark={false} language="en" t={en} onSave={vi.fn()} onClose={vi.fn()} />
      </form>,
    ));
    await user.click(screen.getByRole('button', { name: en('audienceSave') }));
    expect(composerSubmit).not.toHaveBeenCalled();
  });

  it('says when there is no list or follower yet, and when they could not be loaded', async () => {
    services.current.fetchFollows.mockResolvedValue({ data: { following: [], followers: [] }, error: null });
    services.current.fetchReaderLists.mockResolvedValue({ data: { lists: [] }, error: null });
    const { unmount } = render(withQueryClient(
      <AudienceDialog initial={{ readerIds: [], listIds: [] }} isDark={false} language="en" t={en} onSave={vi.fn()} onClose={vi.fn()} />,
    ));
    expect(await screen.findByText(en('audienceNoFollowers'))).toBeInTheDocument();
    expect(screen.getByText(en('audienceNoLists'))).toBeInTheDocument();
    unmount();

    services.current.fetchReaderLists.mockResolvedValue({ data: null, error: 'readerListsLoadError' });
    render(withQueryClient(
      <AudienceDialog initial={{ readerIds: [], listIds: [] }} isDark={false} language="en" t={en} onSave={vi.fn()} onClose={vi.fn()} />,
    ));
    expect(await screen.findByRole('alert')).toHaveTextContent(en('audienceLoadError'));
  });
});
