import { act, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { createTestQueryClient } from '../../test/queryClient';
import { getTranslation } from '../../utils/translations';
import { BulkActionBar } from '../EntriesList/BulkActionBar';
import DiaryVisibilityField from '../DiaryManager/DiaryVisibilityField';
import EntryForm from '../EntryForm/EntryForm';
import { useEntryForm } from '../../hooks/useEntryActions';
import { createEntriesServiceMock } from '../../hooks/useEntryActions.test-helpers';
import { FeatureFlagsContext } from '../FeatureFlags/featureFlags';
import { FeedParticipationContext, useFeedParticipation, usePublicEntries } from './feedParticipation';
import { makeDiary } from '../../test/diaryFixture';

vi.mock('../../contexts/AuthContext', async () => (await import('../../hooks/useEntryActions.test-helpers')).authContextMock());
vi.mock('../../services/api', async () => (await import('../../hooks/useEntryActions.test-helpers')).apiModuleMock());

const t = (key: string, params?: Record<string, string | number>) => getTranslation('en', key, params);

/** The signed-in app of a writer who turned Share in the public feed off, with sharing on for the server. */
function OutOfFeed({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <FeatureFlagsContext.Provider value={{ publicSharing: true }}>
      <FeedParticipationContext.Provider value={{ enabled: false, update: vi.fn() }}>{children}</FeedParticipationContext.Provider>
    </FeatureFlagsContext.Provider>
  );
}

const composer = (visibility: 'private' | 'selected') => (
  <EntryForm
    newEntryText=""
    setNewEntryText={vi.fn()}
    selectedDate={new Date('2024-01-15')}
    setSelectedDate={vi.fn()}
    tags={[]}
    setTags={vi.fn()}
    visibility={visibility}
    setVisibility={vi.fn()}
    format="plain"
    setFormat={vi.fn()}
    allTags={[]}
    formError=""
    onSubmit={vi.fn()}
    theme="dark"
    t={t}
  />
);

describe('for a writer out of the public feed', () => {
  beforeEach(() => vi.clearAllMocks());

  it('counts as in the feed outside the signed-in app, and while sharing is off nothing is public', () => {
    expect(renderHook(() => useFeedParticipation().enabled).result.current).toBe(true);
    expect(renderHook(() => usePublicEntries()).result.current).toBe(true);
    // Outside the app, saving changes nothing
    expect(renderHook(() => useFeedParticipation().update({ enabled: false, madePrivate: 0 })).result.current).toBeUndefined();
    const off = ({ children }: { children: ReactNode }) => (
      <FeatureFlagsContext.Provider value={{ publicSharing: false }}>{children}</FeatureFlagsContext.Provider>
    );
    expect(renderHook(() => usePublicEntries(), { wrapper: off }).result.current).toBe(false);
    expect(renderHook(() => usePublicEntries(), { wrapper: OutOfFeed }).result.current).toBe(false);
  });

  it('locks the composer’s switch on a private entry and says why, and still lets a shared one become private', () => {
    const { unmount } = render(composer('private'), { wrapper: OutOfFeed });
    expect(screen.getByTitle(t('publicFeedOffVisibility'))).toBeDisabled();
    unmount();

    render(composer('selected'), { wrapper: OutOfFeed });
    expect(screen.getByTitle(t('selectedTooltip'))).toBeEnabled();
  });

  it('offers to make entries private or share them with selected people in bulk, not to make them public', () => {
    render(
      <BulkActionBar selectedCount={2} allTags={[]} tagMetadata={{}} diaries={[]} isDark language="en" onBulkAction={vi.fn()} onClearSelection={vi.fn()} t={t} />,
      { wrapper: OutOfFeed },
    );

    expect(screen.queryByRole('button', { name: t('bulkMakePublic') })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: t('bulkMakePrivate') })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: t('bulkShareWithSelected') })).toBeInTheDocument();
  });

  it('keeps a diary’s default private, and lets a public one become private', () => {
    const onChange = vi.fn();
    const { rerender } = render(<DiaryVisibilityField visibility="private" onChange={onChange} publicSharing publicFeed={false} t={t} />);
    expect(screen.getByRole('button', { name: t('diaryVisibilityToggle') })).toBeDisabled();
    expect(screen.getByRole('button', { name: t('diaryVisibilityToggle') })).toHaveAttribute('title', t('publicFeedOffVisibility'));

    rerender(<DiaryVisibilityField visibility="public" onChange={onChange} publicSharing publicFeed={false} t={t} />);
    fireEvent.click(screen.getByRole('button', { name: t('diaryVisibilityToggle') }));
    expect(onChange).toHaveBeenCalledWith('private');
  });

  it('saves a new entry private even when the diary’s default or the writer’s choice is public', async () => {
    const createEntry = vi.fn().mockResolvedValue({ success: true, entryId: 4 });
    await createEntriesServiceMock({ createEntry });
    const queryClient = createTestQueryClient();
    const Wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}><OutOfFeed>{children}</OutOfFeed></QueryClientProvider>
    );
    const { result } = renderHook(() => useEntryForm({}, 1, vi.fn(), [makeDiary({ id: 1, name: 'Daily', visibility: 'public' })]), { wrapper: Wrapper });

    expect(result.current.visibility).toBe('private');
    act(() => {
      result.current.setNewEntryText('Only for me now');
      result.current.setTags(['quiet']);
      result.current.setVisibility('public');
    });
    await act(async () => {
      await result.current.handleSubmit({ preventDefault: vi.fn() });
    });

    expect(createEntry).toHaveBeenCalledWith(expect.objectContaining({ visibility: 'private' }));
  });
});
