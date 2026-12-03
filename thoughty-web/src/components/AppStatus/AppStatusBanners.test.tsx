import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { Announcement, AppStatus } from '../../services/api';
import { currentAppLimits, DEFAULT_APP_LIMITS, setAppLimits } from '../../utils/appLimits';
import { requestAppStatusCheck } from '../../utils/appStatusCheck';
import { getTranslation } from '../../utils/translations';
import AnnouncementBanner from './AnnouncementBanner';
import { announcementText } from './announcementText';
import AppStatusBanners from './AppStatusBanners';
import { APP_STATUS_REFRESH_MS, useAppStatus } from './useAppStatus';

const services = { status: vi.fn(), dismissAnnouncement: vi.fn() };

vi.mock('../../hooks/useAuthenticatedService', () => ({
  useAuthenticatedService: () => services,
}));

const announcement = (overrides: Partial<Announcement> = {}): Announcement => ({
  id: 'a1',
  en: 'Read-only on <b>Sunday</b>',
  fr: '',
  es: '',
  severity: 'info',
  endsAt: null,
  publishedAt: '2026-12-01T09:00:00.000Z',
  dismissed: false,
  ...overrides,
});

const status = (overrides: Partial<AppStatus> = {}): AppStatus => ({
  announcement: announcement(),
  maintenance: { readOnly: false, message: null, since: null },
  limits: DEFAULT_APP_LIMITS,
  ...overrides,
});

const t = (language: 'en' | 'fr') => (key: string, params?: Record<string, string | number>) => getTranslation(language, key, params);

describe('app status banners', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    services.status.mockResolvedValue({ data: status(), error: null });
    services.dismissAnnouncement.mockResolvedValue({ data: { id: 'a1', dismissed: true }, error: null });
  });

  afterEach(() => {
    vi.useRealTimers();
    setAppLimits(DEFAULT_APP_LIMITS);
  });

  it('reads the announcement in the writer’s language, else in English, else in another one written', () => {
    expect(announcementText({ en: 'Hello', fr: 'Bonjour', es: 'Hola' }, 'fr')).toBe('Bonjour');
    expect(announcementText({ en: 'Hello', fr: 'Bonjour', es: 'Hola' }, 'es')).toBe('Hola');
    expect(announcementText({ en: 'Hello', fr: ' ', es: '' }, 'fr')).toBe('Hello');
    expect(announcementText({ en: 'Hello', fr: 'Bonjour', es: '' }, 'es')).toBe('Hello');
    expect(announcementText({ en: '', fr: 'Bonjour', es: '' }, 'en')).toBe('Bonjour');
    expect(announcementText({ en: '', fr: 'Bonjour', es: 'Hola' }, 'es')).toBe('Hola');
    expect(announcementText({ en: '', fr: '', es: 'Hola' }, 'fr')).toBe('Hola');
    expect(announcementText({ en: '', fr: '', es: '' }, 'en')).toBe('');
  });

  it('shows the announcement as plain text in a polite live region, and hides it once dismissed', async () => {
    const { result } = renderHook(() => useAppStatus());
    await waitFor(() => expect(result.current.announcement?.id).toBe('a1'));
    render(<AppStatusBanners {...result.current} language="fr" theme="light" t={t('fr')} />);

    const banner = screen.getByRole('status');
    expect(banner).toHaveTextContent('Annonce');
    // Shown as written, never as markup
    expect(banner).toHaveTextContent('Read-only on <b>Sunday</b>');
    expect(banner.querySelector('b')).toBeNull();
    expect(banner).toHaveClass('light', 'info');

    act(() => result.current.dismiss('a1'));
    expect(services.dismissAnnouncement).toHaveBeenCalledWith('a1');
    expect(result.current.announcement).toBeNull();
  });

  it('shows no announcement the writer dismissed before, and the new one an admin publishes', async () => {
    services.status.mockResolvedValue({ data: status({ announcement: announcement({ dismissed: true }) }), error: null });
    const { result } = renderHook(() => useAppStatus());
    await waitFor(() => expect(services.status).toHaveBeenCalled());
    expect(result.current.announcement).toBeNull();

    services.status.mockResolvedValue({ data: status({ announcement: announcement({ id: 'a2', severity: 'warning' }) }), error: null });
    act(() => requestAppStatusCheck());
    await waitFor(() => expect(result.current.announcement?.id).toBe('a2'));
  });

  it('tells writers Thoughty is read-only, with the admin’s message, and keeps the limits in effect', async () => {
    services.status.mockResolvedValue({
      data: status({ announcement: null, maintenance: { readOnly: true, message: 'Back by 10:00 UTC', since: '2026-12-01T09:00:00.000Z' }, limits: { ...DEFAULT_APP_LIMITS, uploadFileMb: 2 } }),
      error: null,
    });
    const { result } = renderHook(() => useAppStatus());
    await waitFor(() => expect(result.current.maintenance?.readOnly).toBe(true));
    expect(currentAppLimits().uploadFileMb).toBe(2);
    render(<AppStatusBanners {...result.current} language="en" t={t('en')} />);

    const banner = screen.getByRole('status');
    expect(banner).toHaveTextContent('Thoughty is read-only for maintenance.');
    expect(banner).toHaveTextContent('Back by 10:00 UTC');
    expect(screen.queryByRole('button', { name: 'Dismiss this announcement' })).not.toBeInTheDocument();
  });

  it('asks again every five minutes and when the tab comes back, keeping what it knew on a failure', async () => {
    vi.useFakeTimers();
    const { result, unmount } = renderHook(() => useAppStatus());
    await act(async () => { await vi.advanceTimersByTimeAsync(0); });
    expect(services.status).toHaveBeenCalledTimes(1);

    services.status.mockResolvedValue({ data: null, error: 'appStatusLoadError' });
    await act(async () => { await vi.advanceTimersByTimeAsync(APP_STATUS_REFRESH_MS); });
    expect(services.status).toHaveBeenCalledTimes(2);
    expect(result.current.announcement?.id).toBe('a1');

    act(() => { document.dispatchEvent(new Event('visibilitychange')); });
    expect(services.status).toHaveBeenCalledTimes(3);
    unmount();
  });

  it('shows nothing without maintenance or an announcement, and a dismiss button only where it can be dismissed', () => {
    const { container } = render(<AppStatusBanners maintenance={null} announcement={null} dismiss={vi.fn()} t={t('en')} />);
    expect(container).toBeEmptyDOMElement();

    const onDismiss = vi.fn();
    render(<AnnouncementBanner kind="warning" icon="warning" label="Important" text="Hi" onDismiss={onDismiss} t={t('en')} />);
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss this announcement' }));
    expect(onDismiss).toHaveBeenCalled();
    render(<AnnouncementBanner kind="info" icon="megaphone" label="Preview" text="Hi" preview t={t('en')} />);
    expect(screen.getAllByRole('status')).toHaveLength(1);
  });
});
