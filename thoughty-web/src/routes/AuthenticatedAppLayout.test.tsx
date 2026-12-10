import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { getTranslation } from '../utils/translations';
import AuthenticatedAppLayout from './AuthenticatedAppLayout';
import { useQuietMode } from '../components/QuietMode/quietMode';
import { useContentLock } from '../components/ContentLock/contentLockContext';

const lockApi = vi.hoisted(() => ({
  pinSet: true,
  hasLockedContent: false,
  unlocked: false,
  requestUnlock: vi.fn(async () => true),
  lock: vi.fn(async () => undefined),
  ensurePin: vi.fn(async () => true),
  refresh: vi.fn(async () => undefined),
  setEntryLocked: vi.fn(async () => true),
  setDiaryLocked: vi.fn(async () => true),
}));
const lockController = vi.hoisted(() => ({ epoch: 0 }));

// The PIN lock reads the API; its controller is covered by its own tests
vi.mock('../components/ContentLock/useContentLockController', () => ({
  useContentLockController: () => ({ api: lockApi, epoch: lockController.epoch, dialog: null }),
}));

// The writer's calendar reads the API; its provider is covered by its own tests
vi.mock('../components/WritersCalendar/WritersCalendarProvider', () => ({
  default: ({ children }: { children: React.ReactNode }) => children,
}));

function UnblurProbe() {
  const contentLock = useContentLock();
  return <button type="button" onClick={() => void contentLock?.unblur()}>unblur probe</button>;
}

function QuietProbe() {
  return <p data-testid="quiet-probe">{useQuietMode() ? 'quiet' : 'counting'}</p>;
}

const defaultProps = {
  config: { theme: 'dark' as const },
  currentView: 'journal' as const,
  userName: 'Test User',
  onViewChange: vi.fn(),
  onLogout: vi.fn(),
  t: (key: string) => key,
  deleteModalOpen: false,
  onCloseDeleteModal: vi.fn(),
  onConfirmDelete: vi.fn(),
  bulkModalOpen: false,
  onCloseBulkModal: vi.fn(),
  onConfirmBulkDelete: vi.fn(),
  selectedCount: 0,
  entryToast: { visible: false, showCount: 0, show: vi.fn(), hide: vi.fn() },
  notice: { visible: false, showCount: 0, show: vi.fn(), hide: vi.fn() },
  noticeText: '',
  chatEntry: null,
  onCloseChat: vi.fn(),
  onLoadChatHistory: vi.fn().mockResolvedValue([]),
  onSendChat: vi.fn().mockResolvedValue(null),
};

describe('AuthenticatedAppLayout', () => {
  it('renders a skip link that targets the main content landmark', async () => {
    const user = userEvent.setup();
    render(
      <AuthenticatedAppLayout {...defaultProps}>
        <div>Journal content</div>
      </AuthenticatedAppLayout>,
    );

    const skipLink = screen.getByRole('link', { name: 'skipToContent' });
    const main = screen.getByRole('main');

    expect(skipLink).toHaveAttribute('href', '#main-content');
    expect(main).toHaveAttribute('id', 'main-content');
    expect(main).toHaveAttribute('tabindex', '-1');

    await user.click(skipLink);
    expect(main).toHaveFocus();
  });

  it('offers quick capture in the navigation and shows its box when open', () => {
    const quickCapture = {
      isOpen: false, text: '', setText: vi.fn(), saving: false, error: '',
      open: vi.fn(), close: vi.fn(), save: vi.fn(), openInFull: vi.fn(), done: vi.fn(),
    };
    const { rerender } = render(
      <AuthenticatedAppLayout {...defaultProps} quickCapture={quickCapture}>
        <div>Stats</div>
      </AuthenticatedAppLayout>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'quickCapture' }));
    expect(quickCapture.open).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    rerender(
      <AuthenticatedAppLayout {...defaultProps} quickCapture={{ ...quickCapture, isOpen: true }}>
        <div>Stats</div>
      </AuthenticatedAppLayout>,
    );
    expect(screen.getByRole('dialog', { name: 'quickCapture' })).toBeInTheDocument();
  });

  it('shows the simple memoir screen alone: no menu, quick capture box or footer', () => {
    const quickCapture = {
      isOpen: true, text: '', setText: vi.fn(), saving: false, error: '',
      open: vi.fn(), close: vi.fn(), save: vi.fn(), openInFull: vi.fn(), done: vi.fn(),
    };
    render(
      <AuthenticatedAppLayout {...defaultProps} currentView="memoirSimple" quickCapture={quickCapture}>
        <h1>What was home like?</h1>
      </AuthenticatedAppLayout>,
    );

    expect(screen.getByRole('main')).toHaveTextContent('What was home like?');
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.queryByRole('contentinfo')).not.toBeInTheDocument();
  });

  it('blurs entry text from any view with the privacy blur button or shortcut, until the app goes away', () => {
    const { unmount } = render(
      <AuthenticatedAppLayout {...defaultProps}>
        <p className="privacy-text">Entry text</p>
      </AuthenticatedAppLayout>,
    );
    const button = screen.getByRole('button', { name: 'privacyBlur' });

    fireEvent.click(button);
    expect(button).toHaveAttribute('aria-pressed', 'true');
    expect(document.documentElement).toHaveAttribute('data-privacy-blur');

    fireEvent.keyDown(document.body, { key: 'E', ctrlKey: true, shiftKey: true });
    expect(button).toHaveAttribute('aria-pressed', 'false');
    expect(document.documentElement).not.toHaveAttribute('data-privacy-blur');

    fireEvent.keyDown(document.body, { key: 'E', ctrlKey: true, shiftKey: true });
    unmount();
    expect(document.documentElement).not.toHaveAttribute('data-privacy-blur');
  });

  it('asks for the PIN before lifting the blur over locked entries, and locks them again when it goes back on', async () => {
    lockApi.hasLockedContent = true;
    lockApi.lock.mockClear();
    lockApi.requestUnlock.mockClear();
    lockApi.requestUnlock.mockResolvedValueOnce(false);
    render(
      <AuthenticatedAppLayout {...defaultProps}>
        <UnblurProbe />
      </AuthenticatedAppLayout>,
    );
    const button = screen.getByRole('button', { name: 'privacyBlur' });

    fireEvent.click(button);
    expect(lockApi.lock).toHaveBeenCalledTimes(1);
    fireEvent.click(button);
    expect(lockApi.requestUnlock).toHaveBeenCalledTimes(1);
    await screen.findByRole('button', { name: 'privacyBlur' });
    expect(button).toHaveAttribute('aria-pressed', 'true');

    fireEvent.click(button);
    await vi.waitFor(() => expect(button).toHaveAttribute('aria-pressed', 'false'));

    fireEvent.click(button);
    fireEvent.click(screen.getByRole('button', { name: 'unblur probe' }));
    await vi.waitFor(() => expect(button).toHaveAttribute('aria-pressed', 'false'));
    lockApi.hasLockedContent = false;
  });

  it('locks again before signing out', async () => {
    const onLogout = vi.fn();
    render(<AuthenticatedAppLayout {...defaultProps} onLogout={onLogout}><p>View</p></AuthenticatedAppLayout>);
    lockApi.lock.mockClear();
    fireEvent.click(screen.getByTitle('logout'));
    await vi.waitFor(() => expect(onLogout).toHaveBeenCalled());
    expect(lockApi.lock).toHaveBeenCalled();
  });

  it('gives every view quiet mode from the saved settings, off unless turned on', () => {
    const { rerender } = render(
      <AuthenticatedAppLayout {...defaultProps}>
        <QuietProbe />
      </AuthenticatedAppLayout>,
    );
    expect(screen.getByTestId('quiet-probe')).toHaveTextContent('counting');

    rerender(
      <AuthenticatedAppLayout {...defaultProps} config={{ theme: 'dark', quietMode: true }}>
        <QuietProbe />
      </AuthenticatedAppLayout>,
    );
    expect(screen.getByTestId('quiet-probe')).toHaveTextContent('quiet');
  });

  it('keeps the app content inside the main landmark', () => {
    render(
      <AuthenticatedAppLayout {...defaultProps}>
        <button type="button">Child action</button>
      </AuthenticatedAppLayout>,
    );

    expect(screen.getByRole('main')).toContainElement(screen.getByRole('button', { name: 'Child action' }));
  });

  it('focuses the main landmark when the authenticated view changes', () => {
    const { rerender } = render(
      <AuthenticatedAppLayout {...defaultProps}>
        <div>Journal content</div>
      </AuthenticatedAppLayout>,
    );

    const main = screen.getByRole('main');
    expect(main).not.toHaveFocus();

    rerender(
      <AuthenticatedAppLayout {...defaultProps} currentView="tags">
        <div>Tag content</div>
      </AuthenticatedAppLayout>,
    );

    expect(main).toHaveFocus();
  });

  it('opens every new view at the top of the page, without scrolling to the focused content', () => {
    // The skip link test above leaves `#main-content` in the address
    globalThis.history.replaceState(null, '', '/');
    const scrollTo = vi.mocked(globalThis.scrollTo);
    const focus = vi.spyOn(HTMLElement.prototype, 'focus');
    const { rerender } = render(
      <AuthenticatedAppLayout {...defaultProps}>
        <div>Journal content</div>
      </AuthenticatedAppLayout>,
    );
    scrollTo.mockClear();

    rerender(
      <AuthenticatedAppLayout {...defaultProps} currentView="people">
        <div>People content</div>
      </AuthenticatedAppLayout>,
    );

    expect(scrollTo).toHaveBeenCalledWith({ top: 0, left: 0, behavior: 'instant' });
    expect(focus).toHaveBeenCalledWith({ preventScroll: true });
    focus.mockRestore();
  });

  it('leaves the scrolling to a page opened on a place in it', () => {
    const scrollTo = vi.mocked(globalThis.scrollTo);
    const { rerender } = render(
      <AuthenticatedAppLayout {...defaultProps}>
        <div>Journal content</div>
      </AuthenticatedAppLayout>,
    );
    scrollTo.mockClear();
    globalThis.history.replaceState(null, '', '#life-eras');

    rerender(
      <AuthenticatedAppLayout {...defaultProps} currentView="profile">
        <div>Profile content</div>
      </AuthenticatedAppLayout>,
    );

    expect(scrollTo).not.toHaveBeenCalled();
    expect(screen.getByRole('main')).toHaveFocus();
    globalThis.history.replaceState(null, '', '/');
  });

  it.each([
    ['en', 1, 'Move 1 entry to the recycle bin? You can restore it from there for 30 days.'],
    ['en', 2, 'Move 2 entries to the recycle bin? You can restore them from there for 30 days.'],
    ['fr', 1, "Placer 1 entrée dans la corbeille ? Vous pourrez l'y restaurer pendant 30 jours."],
    ['fr', 2, 'Placer 2 entrées dans la corbeille ? Vous pourrez les y restaurer pendant 30 jours.'],
  ] as const)('asks before moving the selected entries to the recycle bin in %s (%i)', (language, count, expected) => {
    render(
      <AuthenticatedAppLayout
        {...defaultProps}
        config={{ theme: 'dark', language }}
        t={(key, params) => getTranslation(language, key, params)}
        bulkModalOpen
        selectedCount={count}
      >
        <div>Journal content</div>
      </AuthenticatedAppLayout>,
    );

    expect(screen.getByText(expected)).toBeInTheDocument();
  });

  it('announces the notice of an entry action and hides it after a while', () => {
    vi.useFakeTimers();
    const hide = vi.fn();
    render(
      <AuthenticatedAppLayout
        {...defaultProps}
        notice={{ visible: true, showCount: 1, show: vi.fn(), hide }}
        noticeText="Impossible de supprimer l’entrée."
      >
        <div>Journal content</div>
      </AuthenticatedAppLayout>,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Impossible de supprimer l’entrée.');
    vi.advanceTimersByTime(6000);
    expect(hide).toHaveBeenCalled();
    vi.useRealTimers();
  });

  it('offers the notice action, such as Undo after a delete, as a status message', () => {
    const run = vi.fn();
    render(
      <AuthenticatedAppLayout
        {...defaultProps}
        notice={{ visible: true, showCount: 1, show: vi.fn(), hide: vi.fn() }}
        noticeText="Entrée placée dans la corbeille"
        noticeAction={{ label: 'Annuler', run }}
      >
        <div>Journal content</div>
      </AuthenticatedAppLayout>,
    );

    expect(screen.getAllByRole('status').some((status) => status.textContent?.includes('Entrée placée dans la corbeille'))).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Annuler' }));
    expect(run).toHaveBeenCalledTimes(1);
  });

  it('shows no notice until an entry action reports one', () => {
    render(
      <AuthenticatedAppLayout {...defaultProps}>
        <div>Journal content</div>
      </AuthenticatedAppLayout>,
    );

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
