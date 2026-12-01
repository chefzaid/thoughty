import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import type { Entry } from '../../types';
import { getTranslation } from '../../utils/translations';
import EntryViewMode from './EntryViewMode';
import { EditForm } from './EntriesList.helpers';
import { createEntryViewModeProps, mockEntries, mockRevisions } from './EntriesList.test-utils';

const en = (key: string, params?: Record<string, string | number>) => getTranslation('en', key, params);
const byMaya: Entry = { ...mockEntries[0], user_id: 2, author: { id: 2, username: 'maya', avatarUrl: null, you: false, formerMember: false } };
const byMe: Entry = { ...mockEntries[0], author: { id: 1, username: 'ana', avatarUrl: null, you: true, formerMember: false } };

/** An entry card of a shared diary (ADR 0026): who wrote it, and what another member's entry offers. */
describe('EntryViewMode in a shared diary', () => {
  it('names another member as its writer and leaves who reads it, its pin, sharing, reminder and AI to them', async () => {
    const user = userEvent.setup();
    const onToggleVisibility = vi.fn();
    render(<EntryViewMode {...createEntryViewModeProps({
      entry: byMaya,
      t: en,
      onToggleVisibility,
      onDiscuss: vi.fn(),
      onSummarize: vi.fn(),
      onMoveToDiary: vi.fn(),
      diaries: [{ id: 1, name: 'Work', icon: '💼' }, { id: 2, name: 'Family', icon: '🏡' }] as never,
    })} />);

    expect(screen.getByText('Written by maya')).toBeInTheDocument();
    const visibility = screen.getByRole('img', { name: 'Only maya can change who reads this entry' });
    await user.click(visibility);
    expect(onToggleVisibility).not.toHaveBeenCalled();
    expect(screen.queryByTitle('Pin entry')).toBeNull();
    expect(screen.queryByTitle('Discuss this entry')).toBeNull();

    await user.click(screen.getByLabelText('More actions'));
    for (const action of ['Share entry', 'Summarize', 'Move to diary…']) {
      expect(screen.queryByTitle(action)).toBeNull();
    }
    expect(screen.getByTitle('Edit')).toBeInTheDocument();
    expect(screen.getByTitle('Archive entry')).toBeInTheDocument();
    expect(screen.getByTitle('Delete')).toBeInTheDocument();
  });

  it('offers AI on an entry a former member left only to the owner it passed to', async () => {
    const left: Entry = { ...mockEntries[0], diary_id: 2, user_id: 5, author: { id: 3, username: 'sam', avatarUrl: null, you: false, formerMember: true } };
    const props = { entry: left, t: en, onDiscuss: vi.fn(), onSummarize: vi.fn() };
    const family = { id: 2, name: 'Family', icon: '🏡', aiMode: 'on' };
    // The writer's own diary: the entry is theirs since sam left
    const { unmount } = render(<EntryViewMode {...createEntryViewModeProps({ ...props, diaries: [family] as never })} />);
    expect(screen.getByTitle('Discuss this entry')).toBeInTheDocument();
    unmount();

    // A diary another writer shared with the reader: the entry is that owner's, and reaches no AI of the reader's
    render(<EntryViewMode {...createEntryViewModeProps({ ...props, diaries: [{ ...family, owner: { id: 5, username: 'ana', avatarUrl: null } }] as never })} />);
    expect(screen.queryByTitle('Discuss this entry')).toBeNull();
  });

  it('links to another member’s entry by their name, and follows a backlink by its writer among theirs', async () => {
    const user = userEvent.setup();
    const onNavigateToEntry = vi.fn();
    const onFetchBacklinks = vi.fn().mockResolvedValue([
      { id: 45, date: '2024-01-11', index: 1, content: 'Lena links [[2024-01-15@maya]].', tags: [], format: 'plain', author: { ...byMaya.author, id: 3, username: 'lena' } },
    ]);
    render(<EntryViewMode {...createEntryViewModeProps({ entry: byMaya, t: en, onNavigateToEntry, onFetchBacklinks })} />);

    expect(screen.getByTitle(/Link to this entry with \[\[2024-01-15#1@maya\]\]/)).toBeInTheDocument();
    expect(await screen.findByText('Written by lena')).toBeInTheDocument();
    await user.click(screen.getByText('Lena links [[2024-01-15@maya]].'));
    expect(onNavigateToEntry).toHaveBeenCalledWith('2024-01-11', 1, expect.objectContaining({ id: byMaya.id }), 'lena');
  });

  it('keeps every action on the reader’s own entry of a shared diary, and says they wrote it', async () => {
    const user = userEvent.setup();
    const onToggleVisibility = vi.fn();
    render(<EntryViewMode {...createEntryViewModeProps({ entry: byMe, t: en, onToggleVisibility })} />);

    expect(screen.getByText('Written by you')).toBeInTheDocument();
    await user.click(screen.getByTitle('Private - only you can see'));
    expect(onToggleVisibility).toHaveBeenCalledWith(byMe);
    expect(screen.getByTitle('Pin entry')).toBeInTheDocument();
  });

  it('shows in a shared diary’s history who replaced each version, and offers no deletion of another member’s', async () => {
    const user = userEvent.setup();
    const revisions = [{ ...mockRevisions[0]!, editedBy: { id: 3, username: 'sam', avatarUrl: null } }];
    render(<EntryViewMode {...createEntryViewModeProps({
      entry: byMaya,
      t: en,
      onFetchHistory: vi.fn().mockResolvedValue(revisions),
      onDeleteRevision: vi.fn(),
    })} />);

    await user.click(screen.getByLabelText('More actions'));
    await user.click(screen.getByTitle('View history'));

    expect(await screen.findByText('· Changed by sam', { exact: false })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Delete' })).toBeNull();
  });

  it('names no editor outside a shared diary', async () => {
    const user = userEvent.setup();
    render(<EntryViewMode {...createEntryViewModeProps({
      t: en,
      onFetchHistory: vi.fn().mockResolvedValue([{ ...mockRevisions[0]!, editedBy: { id: 1, username: 'ana', avatarUrl: null } }]),
    })} />);

    await user.click(screen.getByLabelText('More actions'));
    await user.click(screen.getByTitle('View history'));
    await screen.findByText(/Revision/);
    expect(screen.queryByText(/Changed by/)).toBeNull();
  });
});

describe('EditForm for another member’s entry', () => {
  it('leaves out its place, diary and who reads it, and offers to add pictures and recordings', () => {
    render(
      <EditForm
        config={{ theme: 'dark', language: 'en', entryLocation: true } as never}
        editText="Lunch"
        setEditText={vi.fn()}
        editLocation={{ name: 'Home', latitude: null, longitude: null } as never}
        setEditLocation={vi.fn()}
        editDate={new Date('2024-01-15')}
        setEditDate={vi.fn()}
        allTags={[]}
        tagMetadata={{}}
        editTags={[]}
        setEditTags={vi.fn()}
        editVisibility="private"
        setEditVisibility={vi.fn()}
        editFormat="plain"
        setEditFormat={vi.fn()}
        diaries={[{ id: 1, name: 'Work' }, { id: 2, name: 'Family' }] as never}
        setEditDiaryId={vi.fn()}
        onAddEditFile={vi.fn()}
        onSaveEdit={vi.fn()}
        onCancelEdit={vi.fn()}
        othersEntry
        t={en}
      />,
    );

    expect(screen.getByDisplayValue('Lunch')).toBeInTheDocument();
    expect(screen.queryByDisplayValue('Home')).toBeNull();
    expect(screen.queryByRole('combobox', { name: /Diary/ })).toBeNull();
    expect(screen.queryByTitle('Private')).toBeNull();
    // Every co-writer edits everything, files included (ADR 0026)
    expect(screen.getByTitle('Attach files')).toBeInTheDocument();
  });
});
