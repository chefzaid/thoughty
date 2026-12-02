import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactElement } from 'react';
import { describe, expect, it, vi } from 'vitest';

import type { Entry } from '../../types';
import { getTranslation } from '../../utils/translations';
import EntryViewMode from './EntryViewMode';
import { createEntryViewModeProps, mockEntries } from './EntriesList.test-utils';

const service = vi.hoisted(() => ({ set: vi.fn(async () => ({ data: { diaryIds: [2] }, error: null })), bulk: vi.fn(), diaryDeletion: vi.fn() }));
vi.mock('../../hooks/useAuthenticatedService', () => ({ useAuthenticatedService: () => service }));

const en = (key: string, params?: Record<string, string | number>) => getTranslation('en', key, params);
const diaries = [
  { id: 1, name: 'Travel', icon: '✈️', color: '#2A9D8F', isDefault: true },
  { id: 2, name: 'Family', icon: '👪', color: '#E76F51', coWriterCount: 1 },
  { id: 3, name: 'Vault', icon: '🔒', color: null, isLocked: true },
];
const renderCard = (ui: ReactElement) => render(<QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>);

/** An entry in several diaries on its card (ADR 0027). */
describe('EntryViewMode with other diaries', () => {
  it('shows the other diaries of the writer’s own entry, and chooses them from More actions', async () => {
    const user = userEvent.setup();
    const entry: Entry = { ...mockEntries[0], diary_id: 1, also_in: [3] };
    renderCard(<EntryViewMode {...createEntryViewModeProps({ entry, t: en, diaries: diaries as never })} />);

    expect(within(screen.getByTestId('entry-also-in')).getByText('🔒 Vault')).toBeInTheDocument();
    await user.click(screen.getByLabelText('More actions'));
    await user.click(screen.getByTitle('Also in…'));

    const dialog = screen.getByRole('dialog', { name: 'Also show this entry in' });
    expect(within(dialog).getByText(/Written in ✈️ Travel, its home/)).toBeInTheDocument();
    // Already shown in the vault, which can be left though it takes nothing new
    expect(within(dialog).getByRole('checkbox', { name: /Vault/ })).toBeChecked();
    await user.click(within(dialog).getByRole('checkbox', { name: /Family/ }));
    expect(within(dialog).getByRole('status')).toHaveTextContent('Everyone in 👪 Family will see this entry. Only you can change it.');
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));
    expect(service.set).toHaveBeenCalledWith(entry.id, [3, 2]);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('says why the diaries could not be saved, and keeps the dialog open', async () => {
    const user = userEvent.setup();
    service.set.mockResolvedValueOnce({ data: null, error: 'apiError_ENTRY_DIARIES_MEMOIR' } as never);
    renderCard(<EntryViewMode {...createEntryViewModeProps({ entry: { ...mockEntries[0], diary_id: 1 }, t: en, diaries: diaries as never })} />);

    await user.click(screen.getByLabelText('More actions'));
    await user.click(screen.getByTitle('Also in…'));
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Your memoir’s diary keeps only the memoir’s entries.');
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('offers nothing to change on another member’s entry shown in a shared diary by its writer', async () => {
    const user = userEvent.setup();
    const shown: Entry = {
      ...mockEntries[0], diary_id: 2, linked: true, user_id: 9,
      author: { id: 9, username: 'maya', avatarUrl: null, you: false, formerMember: false },
    };
    renderCard(<EntryViewMode {...createEntryViewModeProps({ entry: shown, t: en, diaries: diaries as never })} />);

    expect(screen.getByTestId('entry-linked-note')).toHaveTextContent('maya shows this entry here. Only they can change it.');
    expect(screen.queryByTitle('Edit')).toBeNull();
    expect(screen.queryByTitle('Add to favorites')).toBeNull();
    await user.click(screen.getByLabelText('More actions'));
    for (const action of ['Archive entry', 'Delete', 'Also in…', 'Show history']) {
      expect(screen.queryByTitle(action)).toBeNull();
    }
  });

  it('offers no other diary to an entry of a locked diary, which keeps to itself', async () => {
    const user = userEvent.setup();
    renderCard(<EntryViewMode {...createEntryViewModeProps({ entry: { ...mockEntries[0], diary_id: 3, diary_locked: true }, t: en, diaries: diaries as never })} />);
    await user.click(screen.getByLabelText('More actions'));
    expect(screen.queryByTitle('Also in…')).toBeNull();
  });
});
