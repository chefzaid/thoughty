import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { getTranslation } from '../../utils/translations';
import DuplicateReview from './DuplicateReview';

const scanResult = {
  analyzedEntries: 2,
  totalEntries: 45,
  truncated: true,
  groups: [{
    confidence: 92,
    reason: 'Both entries reach the same decision about changing jobs.',
    entries: [{
      id: 11,
      date: '2026-01-01',
      index: 1,
      diaryId: 4,
      content: 'I decided to accept the new role.',
      tags: ['career'],
    }, {
      id: 12,
      date: '2026-01-02',
      index: 2,
      diaryId: 4,
      content: 'The new job is the right choice.',
      tags: ['career', 'decision'],
    }],
  }],
};

const t = (key: string, params?: Record<string, string | number>) => (
  params ? `${key}:${Object.values(params).join('/')}` : key
);

describe('DuplicateReview', () => {
  it('scans the active diary and routes deletion through the provided confirmation action', async () => {
    const user = userEvent.setup();
    const onFindDuplicates = vi.fn().mockResolvedValue(scanResult);
    const onDelete = vi.fn();
    render(
      <DuplicateReview
        diaryId={4}
        language="en"
        theme="dark"
        t={t}
        onFindDuplicates={onFindDuplicates}
        onDelete={onDelete}
        onNavigateToEntry={vi.fn()}
      />,
    );

    const trigger = screen.getByRole('button', { name: 'findDuplicates' });
    await user.click(trigger);

    expect(onFindDuplicates).toHaveBeenCalledWith(4);
    expect(await screen.findByText(scanResult.groups[0]!.reason)).toBeVisible();
    expect(screen.getByText('duplicateScanCount_other:2/45')).toBeVisible();
    expect(screen.getByText('duplicateScanLimited')).toBeVisible();
    expect(screen.getByRole('button', { name: 'close' })).toHaveFocus();

    await user.click(screen.getAllByRole('button', { name: 'deleteDuplicateEntry' })[0]!);

    expect(onDelete).toHaveBeenCalledWith(11);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await waitFor(() => expect(trigger).toHaveFocus());
  });

  it('opens a matched entry and closes on Escape', async () => {
    const user = userEvent.setup();
    const onNavigateToEntry = vi.fn();
    render(
      <DuplicateReview
        diaryId={null}
        language="en"
        t={t}
        onFindDuplicates={vi.fn().mockResolvedValue(scanResult)}
        onDelete={vi.fn()}
        onNavigateToEntry={onNavigateToEntry}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'findDuplicates' }));
    await user.click(await screen.findAllByRole('button', { name: 'openDuplicateEntry' }).then(
      (buttons) => buttons[1]!,
    ));
    expect(onNavigateToEntry).toHaveBeenCalledWith('2026-01-02', 2);

    await user.click(screen.getByRole('button', { name: 'findDuplicates' }));
    await screen.findByRole('dialog');
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('allows retrying a failed scan and reports an empty result', async () => {
    const user = userEvent.setup();
    const onFindDuplicates = vi.fn()
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ analyzedEntries: 1, totalEntries: 1, truncated: false, groups: [] });
    render(
      <DuplicateReview
        diaryId={1}
        language="en"
        t={t}
        onFindDuplicates={onFindDuplicates}
        onDelete={vi.fn()}
        onNavigateToEntry={vi.fn()}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'findDuplicates' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('duplicateScanError');
    await user.click(screen.getByRole('button', { name: 'tryAgain' }));

    expect(await screen.findByText('noDuplicatesFound')).toBeVisible();
    expect(onFindDuplicates).toHaveBeenCalledTimes(2);
  });

  it('shows in-flight state, traps focus, and closes from the backdrop', async () => {
    const user = userEvent.setup();
    let resolveScan!: (value: typeof scanResult) => void;
    const pendingScan = new Promise<typeof scanResult>((resolve) => {
      resolveScan = resolve;
    });
    render(
      <DuplicateReview
        diaryId={null}
        language="en"
        theme="light"
        t={t}
        onFindDuplicates={vi.fn().mockReturnValue(pendingScan)}
        onDelete={vi.fn()}
        onNavigateToEntry={vi.fn()}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'findDuplicates' }));
    expect(screen.getByText('scanningDuplicates')).toBeVisible();
    resolveScan(scanResult);

    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveClass('light');
    const closeButton = screen.getByRole('button', { name: 'close' });
    const deleteButtons = screen.getAllByRole('button', { name: 'deleteDuplicateEntry' });
    expect(closeButton).toHaveFocus();

    await user.tab({ shift: true });
    expect(deleteButtons.at(-1)).toHaveFocus();
    await user.tab();
    expect(closeButton).toHaveFocus();

    await user.click(document.querySelector('.duplicate-review-backdrop')!);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it.each([
    ['en', 'Analyzed 1 of 1 entry.'],
    ['fr', '1 sur 1 entrée analysée.'],
  ] as const)('writes a single scanned entry in %s', async (language, expected) => {
    const user = userEvent.setup();
    const translate = (key: string, params?: Record<string, string | number>) => getTranslation(language, key, params);
    render(
      <DuplicateReview
        diaryId={1}
        language={language}
        t={translate}
        onFindDuplicates={vi.fn().mockResolvedValue({ analyzedEntries: 1, totalEntries: 1, truncated: false, groups: [] })}
        onDelete={vi.fn()}
        onNavigateToEntry={vi.fn()}
      />,
    );

    await user.click(screen.getByRole('button', { name: translate('findDuplicates') }));
    expect(await screen.findByText(expected)).toBeVisible();
  });

  it('says a scan of all diaries left those with AI off out, and says nothing of them otherwise', async () => {
    const user = userEvent.setup();
    const props = { diaryId: null, language: 'en' as const, t, onFindDuplicates: vi.fn().mockResolvedValue(scanResult), onDelete: vi.fn(), onNavigateToEntry: vi.fn() };
    const { unmount } = render(<DuplicateReview {...props} aiOffLeftOut />);

    await user.click(screen.getByRole('button', { name: 'findDuplicates' }));
    expect(await screen.findByText('diaryAiOffLeftOut')).toBeVisible();
    unmount();

    render(<DuplicateReview {...props} />);
    await user.click(screen.getByRole('button', { name: 'findDuplicates' }));
    expect(await screen.findByText('duplicateScanCount_other:2/45')).toBeVisible();
    expect(screen.queryByText('diaryAiOffLeftOut')).not.toBeInTheDocument();
  });

  it.each([
    ['en', 'January 1, 2026', 'January 2, 2026'],
    ['fr', '1 janvier 2026', '2 janvier 2026'],
  ] as const)('writes each matched entry\'s day as %s writes a date', async (language, first, second) => {
    const user = userEvent.setup();
    const translate = (key: string, params?: Record<string, string | number>) => getTranslation(language, key, params);
    render(
      <DuplicateReview
        diaryId={4}
        language={language}
        t={translate}
        onFindDuplicates={vi.fn().mockResolvedValue(scanResult)}
        onDelete={vi.fn()}
        onNavigateToEntry={vi.fn()}
      />,
    );

    await user.click(screen.getByRole('button', { name: translate('findDuplicates') }));
    expect(await screen.findByText(first)).toHaveAttribute('dateTime', '2026-01-01');
    expect(screen.getByText(second)).toHaveAttribute('dateTime', '2026-01-02');
    expect(screen.queryByText('2026-01-01')).not.toBeInTheDocument();
  });
});
