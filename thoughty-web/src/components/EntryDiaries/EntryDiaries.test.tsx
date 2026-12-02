import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactElement } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { getTranslation } from '../../utils/translations';
import AlsoInDialog from './AlsoInDialog';
import AlsoInBadges from './AlsoInBadges';
import BulkAlsoInDialog from './BulkAlsoInDialog';
import ComposerAlsoIn from './ComposerAlsoIn';
import { BulkActionBar } from '../EntriesList/BulkActionBar';
import { diaryTakesEntry, isSharedDiary } from './entryDiaries';

const service = vi.hoisted(() => ({ set: vi.fn(), bulk: vi.fn(), diaryDeletion: vi.fn() }));
vi.mock('../../hooks/useAuthenticatedService', () => ({ useAuthenticatedService: () => service }));

const en = (key: string, params?: Record<string, string | number>) => getTranslation('en', key, params);
const fr = (key: string, params?: Record<string, string | number>) => getTranslation('fr', key, params);
const diaries = [
  { id: 1, name: 'Travel', icon: '✈️', color: '#2A9D8F', isDefault: true },
  { id: 2, name: 'Family', icon: '👪', color: '#E76F51', coWriterCount: 1 },
  { id: 3, name: 'Vault', icon: '🔒', color: null, isLocked: true },
  { id: 4, name: 'Ana’s', icon: '🏡', color: null, owner: { id: 7 } },
];
const withQueries = (ui: ReactElement) => render(<QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>);

describe('entry diaries helpers', () => {
  it('tells shared diaries, and which diaries take an entry', () => {
    expect(diaries.map(isSharedDiary)).toEqual([false, true, false, true]);
    expect(diaryTakesEntry(diaries[0]!, {})).toBe(true);
    expect(diaryTakesEntry(diaries[2]!, {})).toBe(false);
    expect(diaryTakesEntry(diaries[0]!, { diary_locked: true })).toBe(false);
    expect(diaryTakesEntry(diaries[1]!, { sealed_until: '2030-01-01' })).toBe(false);
    expect(diaryTakesEntry(diaries[0]!, { is_locked: true })).toBe(true);
  });
});

describe('AlsoInDialog', () => {
  it('keeps a locked or sealed entry out of shared diaries and a locked diary, and refuses more than ten', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn(async () => null);
    const many = Array.from({ length: 12 }, (_, index) => ({ id: 10 + index, name: `D${index}`, icon: '📓', color: null }));
    render(<AlsoInDialog entry={{ sealed_until: '2030-01-01' }} homeDiaryId={1} diaries={[...diaries, ...many]} isDark={false} onSave={onSave} onClose={vi.fn()} t={en} />);

    expect(screen.getByRole('checkbox', { name: /Family/ })).toBeDisabled();
    expect(screen.getByRole('checkbox', { name: /Vault/ })).toBeDisabled();
    expect(screen.getByText('A locked or sealed entry stays out of shared diaries.')).toBeInTheDocument();
    expect(screen.queryByRole('checkbox', { name: /Travel/ })).toBeNull();
    for (const index of Array.from({ length: 11 }, (_, at) => at)) {
      await user.click(screen.getByRole('checkbox', { name: new RegExp(`D${index}$`) }));
    }
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByRole('alert')).toHaveTextContent('An entry can be in at most 10 other diaries.');
    expect(onSave).not.toHaveBeenCalled();
  });

  it('says when there is no other diary, in French too', () => {
    render(<AlsoInDialog entry={{}} homeDiaryId={1} diaries={[diaries[0]!]} isDark onSave={vi.fn()} onClose={vi.fn()} t={fr} />);
    expect(screen.getByRole('dialog', { name: 'Montrer aussi cette entrée dans' })).toBeInTheDocument();
    expect(screen.getByText('Vous n’avez pas d’autre journal où la montrer.')).toBeInTheDocument();
  });
});

describe('AlsoInBadges', () => {
  it('names the other diaries it knows, and nothing without any', () => {
    const { rerender, container } = render(<AlsoInBadges entry={{ also_in: [2, 99] }} diaries={diaries} isDark t={en} />);
    expect(screen.getByTestId('entry-also-in')).toHaveTextContent('Also in👪 Family');
    rerender(<AlsoInBadges entry={{ also_in: [] }} diaries={diaries} isDark={false} t={en} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe('ComposerAlsoIn', () => {
  it('picks other diaries for the new entry and says how many', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const { rerender } = render(<ComposerAlsoIn homeDiaryId={1} diaries={diaries} selected={[]} onChange={onChange} sealed={false} theme="dark" language="en" t={en} />);

    await user.click(screen.getByRole('button', { name: 'Also in…' }));
    await user.click(screen.getByRole('checkbox', { name: /Family/ }));
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(onChange).toHaveBeenCalledWith([2]);
    expect(screen.queryByRole('dialog')).toBeNull();

    rerender(<ComposerAlsoIn homeDiaryId={1} diaries={diaries} selected={[2, 1]} onChange={onChange} sealed theme="light" language="fr" t={fr} />);
    expect(screen.getByRole('button', { name: 'Aussi dans 1 journal' })).toBeInTheDocument();
  });

  it('keeps its own Save from saving the composer it sits in', async () => {
    const user = userEvent.setup();
    const saveEntry = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
    render(
      <form onSubmit={saveEntry}>
        <ComposerAlsoIn homeDiaryId={1} diaries={diaries} selected={[]} onChange={vi.fn()} sealed={false} theme="dark" language="en" t={en} />
      </form>,
    );
    await user.click(screen.getByRole('button', { name: 'Also in…' }));
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(saveEntry).not.toHaveBeenCalled();
  });

  it('is left out with no other diary', () => {
    const { container } = render(<ComposerAlsoIn homeDiaryId={1} diaries={[diaries[0]!]} selected={[]} onChange={vi.fn()} sealed={false} theme="dark" language="en" t={en} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe('BulkAlsoInDialog', () => {
  it('adds and removes the selected entries, saying how many changed and how many stayed', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    service.bulk
      .mockResolvedValueOnce({ data: { success: true, affectedCount: 2, skippedCount: 1 }, error: null })
      .mockResolvedValueOnce({ data: { success: true, affectedCount: 1, skippedCount: 0 }, error: null })
      .mockResolvedValueOnce({ data: null, error: 'apiError_ENTRY_DIARIES_LOCKED' });
    withQueries(<BulkAlsoInDialog selectedIds={[5, 6, 7]} diaries={diaries} isDark language="en" onClose={onClose} t={en} />);

    expect(screen.queryByRole('radio', { name: /Vault/ })).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Add to this diary' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Choose a diary first.');
    await user.click(screen.getByRole('radio', { name: /Family/ }));
    expect(screen.getByText('Everyone in 👪 Family will see this entry. Only you can change it.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Add to this diary' }));
    expect(service.bulk).toHaveBeenLastCalledWith([5, 6, 7], 2, 'add');
    const outcome = within(screen.getAllByRole('status').at(-1)!);
    expect(outcome.getByText('2 entries added to 👪 Family.')).toBeInTheDocument();
    expect(outcome.getByText(/1 entry stayed as it was/)).toBeInTheDocument();

    await user.click(screen.getByRole('radio', { name: /Travel/ }));
    await user.click(screen.getByRole('button', { name: 'Remove from this diary' }));
    expect(service.bulk).toHaveBeenLastCalledWith([5, 6, 7], 1, 'remove');
    expect(screen.getByText('1 entry removed from ✈️ Travel.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Add to this diary' }));
    expect(screen.getByRole('alert')).toHaveTextContent('A locked diary’s entries show only in it');

    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalledWith(true);
  });
});

describe('the bulk Also in…', () => {
  it('opens on the selected entries, and clears the selection once they changed', async () => {
    const user = userEvent.setup();
    const onClearSelection = vi.fn();
    service.bulk.mockResolvedValueOnce({ data: { success: true, affectedCount: 2, skippedCount: 0 }, error: null });
    withQueries(
      <BulkActionBar selectedCount={2} selectedIds={[5, 6]} allTags={[]} tagMetadata={{}} diaries={diaries as never} isDark={false}
        language="en" onBulkAction={vi.fn()} onClearSelection={onClearSelection} t={en} />,
    );

    await user.click(screen.getByRole('button', { name: 'Also in…' }));
    await user.click(screen.getByRole('radio', { name: /Travel/ }));
    await user.click(screen.getByRole('button', { name: 'Add to this diary' }));
    expect(service.bulk).toHaveBeenLastCalledWith([5, 6], 1, 'add');
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(onClearSelection).toHaveBeenCalledTimes(1);
  });
});
