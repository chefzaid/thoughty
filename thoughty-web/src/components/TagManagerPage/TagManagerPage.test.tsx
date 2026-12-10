import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { parseTagMetadata, serializeTagMetadata } from '../../utils/tagMetadata';
import { getTranslation } from '../../utils/translations';
import TagManagerPage from './TagManagerPage';

vi.mock('../ProfilePage/TagOrganizationSection', () => ({
  default: ({ allTags, setLocalConfig, setRenameDrafts, onDeleteTag, tagUsage, sharedTagUsage }: {
    allTags: string[];
    setLocalConfig: (updater: (prev: Record<string, unknown>) => Record<string, unknown>) => void;
    setRenameDrafts: (value: Record<string, string>) => void;
    onDeleteTag: (tag: string) => void;
    tagUsage: Record<string, number>;
    sharedTagUsage: Record<string, number>;
  }) => (
    <>
      <button
        type="button"
        onClick={() => {
          setLocalConfig((prev) => ({
            ...prev,
            tagMetadata: serializeTagMetadata({ focus: { color: '#FF0000' } }),
          }));
          setRenameDrafts({ focus: 'focus-updated' });
        }}
      >
        mock-edit
      </button>
      <button type="button" onClick={() => setRenameDrafts({ draft: 'draft-renamed' })}>
        mock-rename-unused
      </button>
      <button type="button" onClick={() => onDeleteTag('focus')}>mock-delete-focus</button>
      <button type="button" onClick={() => onDeleteTag('draft')}>mock-delete-draft</button>
      <span data-testid="focus-usage">{tagUsage.focus ?? 0}</span>
      <span data-testid="listed-tags">{allTags.join(',')}</span>
      <span data-testid="shared-usage">{JSON.stringify(sharedTagUsage)}</span>
      <button type="button" onClick={() => onDeleteTag('theirs')}>mock-delete-theirs</button>
      <button type="button" onClick={() => onDeleteTag('trip')}>mock-delete-trip</button>
    </>
  ),
}));

vi.mock('./JournalRetagReview', () => ({
  default: () => <button type="button">organizeJournalTags</button>,
}));

describe('TagManagerPage', () => {
  const baseConfig = {
    name: 'User',
    theme: 'dark' as const,
    tagMetadata: serializeTagMetadata({ focus: { color: '#22C55E' } }),
  };

  it('saves updates after successful rename flow and shows toast', async () => {
    const user = userEvent.setup();
    const onRenameTag = vi.fn().mockResolvedValue(true);
    const onUpdateConfig = vi.fn().mockResolvedValue(true);

    render(
      <TagManagerPage
        config={baseConfig}
        allTags={['focus']}
        onUpdateConfig={onUpdateConfig}
        onRenameTag={onRenameTag}
        onDeleteTag={vi.fn().mockResolvedValue(true)}
        onLoadTagUsage={vi.fn().mockResolvedValue([])}
        onRetagApplied={vi.fn().mockResolvedValue(undefined)}
        t={(key: string) => key}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'mock-edit' }));
    await user.click(screen.getByRole('button', { name: 'saveSettings' }));

    await waitFor(() => {
      expect(onRenameTag).toHaveBeenCalledWith('focus', 'focus-updated');
      expect(onUpdateConfig).toHaveBeenCalledTimes(1);
    });

    const savedConfig = onUpdateConfig.mock.calls[0]?.[0] as { tagMetadata?: string };
    expect(parseTagMetadata(savedConfig.tagMetadata)).toEqual({
      'focus-updated': { color: '#FF0000' },
    });

    expect(screen.getByText('settingsSaved')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.queryByText('settingsSaved')).not.toBeInTheDocument();
    }, { timeout: 4000 });
  });

  it('shows no saved message when the settings could not be saved', async () => {
    const user = userEvent.setup();
    const onUpdateConfig = vi.fn().mockResolvedValue(false);

    render(
      <TagManagerPage
        config={baseConfig}
        allTags={['focus']}
        onUpdateConfig={onUpdateConfig}
        onRenameTag={vi.fn().mockResolvedValue(true)}
        onDeleteTag={vi.fn().mockResolvedValue(true)}
        onLoadTagUsage={vi.fn().mockResolvedValue([])}
        onRetagApplied={vi.fn().mockResolvedValue(undefined)}
        t={(key: string) => key}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'mock-edit' }));
    await user.click(screen.getByRole('button', { name: 'saveSettings' }));

    await waitFor(() => expect(onUpdateConfig).toHaveBeenCalledTimes(1));
    expect(screen.queryByText('settingsSaved')).not.toBeInTheDocument();
  });

  it('stops save flow when a rename fails', async () => {
    const user = userEvent.setup();
    const onRenameTag = vi.fn().mockResolvedValue(false);
    const onUpdateConfig = vi.fn().mockResolvedValue(true);

    render(
      <TagManagerPage
        config={baseConfig}
        allTags={['focus']}
        onUpdateConfig={onUpdateConfig}
        onRenameTag={onRenameTag}
        onDeleteTag={vi.fn().mockResolvedValue(true)}
        onLoadTagUsage={vi.fn().mockResolvedValue([])}
        onRetagApplied={vi.fn().mockResolvedValue(undefined)}
        t={(key: string) => key}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'mock-edit' }));
    await user.click(screen.getByRole('button', { name: 'saveSettings' }));

    await waitFor(() => {
      expect(onRenameTag).toHaveBeenCalledWith('focus', 'focus-updated');
    });

    expect(onUpdateConfig).not.toHaveBeenCalled();
    expect(screen.queryByText('settingsSaved')).not.toBeInTheDocument();
  });

  it('saves directly when there are no pending renames', async () => {
    const user = userEvent.setup();
    const onRenameTag = vi.fn().mockResolvedValue(true);
    const onUpdateConfig = vi.fn().mockResolvedValue(true);

    render(
      <TagManagerPage
        config={baseConfig}
        allTags={['focus']}
        onUpdateConfig={onUpdateConfig}
        onRenameTag={onRenameTag}
        onDeleteTag={vi.fn().mockResolvedValue(true)}
        onLoadTagUsage={vi.fn().mockResolvedValue([])}
        onRetagApplied={vi.fn().mockResolvedValue(undefined)}
        t={(key: string) => key}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'saveSettings' }));

    await waitFor(() => {
      expect(onUpdateConfig).toHaveBeenCalledTimes(1);
    });

    expect(onRenameTag).not.toHaveBeenCalled();
  });

  describe('tag CRUD', () => {
    const configWithDraft = {
      ...baseConfig,
      tagMetadata: serializeTagMetadata({ focus: { color: '#22C55E' }, draft: { color: '#2563EB' } }),
    };

    const renderPage = (overrides: Partial<Parameters<typeof TagManagerPage>[0]> = {}) => {
      const props = {
        config: configWithDraft,
        allTags: ['focus'],
        onUpdateConfig: vi.fn().mockResolvedValue(true),
        onRenameTag: vi.fn().mockResolvedValue(true),
        onDeleteTag: vi.fn().mockResolvedValue(true),
        onLoadTagUsage: vi.fn().mockResolvedValue([{ tag: 'focus', count: 3 }]),
        onRetagApplied: vi.fn().mockResolvedValue(undefined),
        t: (key: string, params?: Record<string, string | number>) =>
          params ? `${key}:${JSON.stringify(params)}` : key,
        ...overrides,
      };
      render(<TagManagerPage {...props} />);
      return props;
    };

    it.each([
      ['en', 'Delete #focus? It will be removed from 1 entry. The entry itself is kept.'],
      ['fr', "Supprimer #focus ? Il sera retiré de 1 entrée. L'entrée elle-même est conservée."],
    ] as const)('asks before deleting a tag used once in %s', async (language, expected) => {
      const user = userEvent.setup();
      renderPage({
        config: { ...configWithDraft, language },
        onLoadTagUsage: vi.fn().mockResolvedValue([{ tag: 'focus', count: 1 }]),
        t: (key: string, params?: Record<string, string | number>) => getTranslation(language, key, params),
      });
      await screen.findByText('1');

      await user.click(screen.getByRole('button', { name: 'mock-delete-focus' }));
      expect(screen.getByText(expected)).toBeInTheDocument();
    });

    it('lists a tag only log items carry and deletes it through the API, which takes it off them', async () => {
      const user = userEvent.setup();
      const props = renderPage({ allTags: [], onLoadTagUsage: vi.fn().mockResolvedValue([{ tag: 'trip', count: 0, sharedCount: 0, lifeItemCount: 2 }]) });
      await waitFor(() => expect(screen.getByTestId('listed-tags')).toHaveTextContent('trip'));

      await user.click(screen.getByRole('button', { name: 'mock-delete-trip' }));
      await user.click(screen.getByRole('button', { name: 'delete' }));
      await waitFor(() => expect(props.onDeleteTag).toHaveBeenCalledWith('trip'));
    });

    it('loads tag usage counts', async () => {
      renderPage();

      expect(await screen.findByText('3')).toBeInTheDocument();
    });

    it('creates a tag with an assigned color', async () => {
      const user = userEvent.setup();
      const props = renderPage();

      await user.type(screen.getByPlaceholderText('newTagPlaceholder'), '#Gratitude');
      await user.click(screen.getByRole('button', { name: 'addTag' }));

      await waitFor(() => expect(props.onUpdateConfig).toHaveBeenCalledTimes(1));
      const savedConfig = vi.mocked(props.onUpdateConfig).mock.calls[0]?.[0] as { tagMetadata?: string };
      expect(parseTagMetadata(savedConfig.tagMetadata).gratitude?.color).toMatch(/^#[0-9A-F]{6}$/i);
      expect(screen.getByPlaceholderText('newTagPlaceholder')).toHaveValue('');
    });

    it('keeps the new tag name and the page settings when the save fails', async () => {
      const user = userEvent.setup();
      const props = renderPage({ onUpdateConfig: vi.fn().mockResolvedValue(false) });

      await user.type(screen.getByPlaceholderText('newTagPlaceholder'), 'Gratitude');
      await user.click(screen.getByRole('button', { name: 'addTag' }));

      await waitFor(() => expect(props.onUpdateConfig).toHaveBeenCalledTimes(1));
      // The name stays, so the writer can try again
      expect(screen.getByPlaceholderText('newTagPlaceholder')).toHaveValue('Gratitude');
    });

    it('stops after a failed save when deleting an unused tag', async () => {
      const user = userEvent.setup();
      const props = renderPage({ allTags: [], onUpdateConfig: vi.fn().mockResolvedValue(false) });

      await waitFor(() => expect(props.onLoadTagUsage).toHaveBeenCalledTimes(1));

      await user.click(screen.getByRole('button', { name: 'mock-delete-draft' }));
      await user.click(screen.getByRole('button', { name: 'delete' }));

      await waitFor(() => expect(props.onUpdateConfig).toHaveBeenCalledTimes(1));
      expect(props.onDeleteTag).not.toHaveBeenCalled();
      // No usage refresh after a save that did not happen
      expect(props.onLoadTagUsage).toHaveBeenCalledTimes(1);
    });

    it('rejects a tag that already exists', async () => {
      const user = userEvent.setup();
      const props = renderPage();

      await user.type(screen.getByPlaceholderText('newTagPlaceholder'), 'Focus');
      await user.click(screen.getByRole('button', { name: 'addTag' }));

      expect(screen.getByRole('alert')).toHaveTextContent('tagAlreadyExists');
      expect(props.onUpdateConfig).not.toHaveBeenCalled();
    });

    it('deletes a used tag from entries after confirmation and drops its metadata', async () => {
      const user = userEvent.setup();
      const props = renderPage();
      await screen.findByText('3');

      await user.click(screen.getByRole('button', { name: 'mock-delete-focus' }));
      expect(screen.getByText('deleteTagConfirm_other:{"tag":"focus","count":"3"}')).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'delete' }));

      await waitFor(() => expect(props.onUpdateConfig).toHaveBeenCalledTimes(1));
      expect(props.onDeleteTag).toHaveBeenCalledWith('focus');
      const savedConfig = vi.mocked(props.onUpdateConfig).mock.calls[0]?.[0] as { tagMetadata?: string };
      expect(parseTagMetadata(savedConfig.tagMetadata)).toEqual({ draft: { color: '#2563EB' } });
    });

    it('deletes an unused tag without touching entries', async () => {
      const user = userEvent.setup();
      const props = renderPage();

      await user.click(screen.getByRole('button', { name: 'mock-delete-draft' }));
      await user.click(screen.getByRole('button', { name: 'delete' }));

      await waitFor(() => expect(props.onUpdateConfig).toHaveBeenCalledTimes(1));
      expect(props.onDeleteTag).not.toHaveBeenCalled();
    });

    it('keeps metadata when deleting a tag from entries fails', async () => {
      const user = userEvent.setup();
      const props = renderPage({ onDeleteTag: vi.fn().mockResolvedValue(false) });

      await user.click(screen.getByRole('button', { name: 'mock-delete-focus' }));
      await user.click(screen.getByRole('button', { name: 'delete' }));

      expect(await screen.findByRole('alert')).toHaveTextContent('deleteTagFailed');
      expect(props.onUpdateConfig).not.toHaveBeenCalled();
    });

    it('renames an unused tag without calling the entries API', async () => {
      const user = userEvent.setup();
      const props = renderPage();

      await user.click(screen.getByRole('button', { name: 'mock-rename-unused' }));
      await user.click(screen.getByRole('button', { name: 'saveSettings' }));

      await waitFor(() => expect(props.onUpdateConfig).toHaveBeenCalledTimes(1));
      expect(props.onRenameTag).not.toHaveBeenCalled();
      const savedConfig = vi.mocked(props.onUpdateConfig).mock.calls[0]?.[0] as { tagMetadata?: string };
      expect(parseTagMetadata(savedConfig.tagMetadata)['draft-renamed']).toEqual({ color: '#2563EB' });
    });
  });

  it('lists the shared diaries’ tags, says renames keep the co-writers’ tags, and deletes one only they use from its look only', async () => {
    const user = userEvent.setup();
    const onDeleteTag = vi.fn().mockResolvedValue(true);
    const onUpdateConfig = vi.fn().mockResolvedValue(true);

    render(
      <TagManagerPage
        config={{ ...baseConfig, tagMetadata: serializeTagMetadata({ theirs: { color: '#22C55E' } }) }}
        allTags={['focus', 'theirs']}
        onUpdateConfig={onUpdateConfig}
        onRenameTag={vi.fn()}
        onDeleteTag={onDeleteTag}
        onLoadTagUsage={vi.fn().mockResolvedValue([
          { tag: 'focus', count: 2, sharedCount: 0 },
          { tag: 'theirs', count: 0, sharedCount: 3 },
          { tag: 'kite', count: 0, sharedCount: 1 },
        ])}
        onRetagApplied={vi.fn().mockResolvedValue(undefined)}
        t={(key: string) => getTranslation('en', key)}
      />,
    );

    await waitFor(() => expect(screen.getByTestId('listed-tags')).toHaveTextContent('focus,theirs,kite'));
    expect(screen.getByTestId('shared-usage')).toHaveTextContent('{"theirs":3,"kite":1}');
    expect(screen.getByText(/Renaming or deleting a tag changes your own entries only/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'mock-delete-theirs' }));
    await user.click(screen.getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(onUpdateConfig).toHaveBeenCalled());
    expect(onDeleteTag).not.toHaveBeenCalled();
    expect(parseTagMetadata((onUpdateConfig.mock.calls[0]![0] as { tagMetadata: string }).tagMetadata)).toEqual({});
  });
});
