import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { AdminLimit, AdminSettings } from '../../services/api';
import { currentAppLimits, DEFAULT_APP_LIMITS, setAppLimits } from '../../utils/appLimits';
import { getTranslation } from '../../utils/translations';
import AdminSettingsPage from './AdminSettingsPage';

const services = {
  get: vi.fn(),
  publishAnnouncement: vi.fn(),
  unpublishAnnouncement: vi.fn(),
  setMaintenance: vi.fn(),
  setLimit: vi.fn(),
  resetLimit: vi.fn(),
};

vi.mock('../../hooks/useAuthenticatedService', () => ({
  useAuthenticatedService: () => services,
}));

const limit = (overrides: Partial<AdminLimit> = {}): AdminLimit => ({
  key: 'pushDevices',
  unit: 'count',
  value: 10,
  default: 10,
  min: 1,
  max: 20,
  overridden: false,
  updatedAt: null,
  updatedBy: null,
  ...overrides,
});

const settings = (overrides: Partial<AdminSettings> = {}): AdminSettings => ({
  announcement: null,
  maintenance: { readOnly: false, message: null, since: null, updatedBy: null },
  limits: [limit(), limit({ key: 'uploadFileMb', unit: 'megabytes', value: 5, default: 5, max: 10 })],
  cacheSeconds: 30,
  ...overrides,
});

const ok = (data: AdminSettings) => ({ data, error: null });

function renderPage(language: 'en' | 'fr' = 'en', theme: 'light' | 'dark' = 'dark') {
  return render(<AdminSettingsPage theme={theme} language={language} t={(key, params) => getTranslation(language, key, params)} />);
}

describe('AdminSettingsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    services.get.mockResolvedValue(ok(settings()));
  });

  afterEach(() => setAppLimits(DEFAULT_APP_LIMITS));

  it('turns read-only maintenance on with a message and a note, then off', async () => {
    const on = settings({ maintenance: { readOnly: true, message: 'Back at ten', since: '2026-12-01T09:00:00.000Z', updatedBy: 'owner' } });
    services.setMaintenance.mockResolvedValueOnce(ok(on)).mockResolvedValueOnce(ok(settings()));
    renderPage();

    const section = await screen.findByRole('region', { name: 'Read-only maintenance' });
    expect(within(section).getByText('Off: writers save as usual.')).toBeInTheDocument();
    fireEvent.change(within(section).getByLabelText('Message to writers (optional)'), { target: { value: 'Back at ten' } });
    fireEvent.change(within(section).getByLabelText('Note for the admin log (optional)'), { target: { value: 'Migration' } });
    fireEvent.click(within(section).getByRole('button', { name: 'Make Thoughty read-only' }));

    await waitFor(() => expect(services.setMaintenance).toHaveBeenCalledWith(true, 'Back at ten', 'Migration'));
    expect(await screen.findByText('Thoughty is read-only. Every server applies it within 30 seconds.')).toBeInTheDocument();
    expect(within(section).getByText(/On since .*, turned on by owner\./)).toBeInTheDocument();
    fireEvent.click(within(section).getByRole('button', { name: 'Turn read-only off' }));
    await waitFor(() => expect(services.setMaintenance).toHaveBeenLastCalledWith(false, 'Back at ten', ''));
    expect(await screen.findByText('Thoughty is writable again.')).toBeInTheDocument();
  });

  it('checks the announcement, previews it in each language, publishes and unpublishes it', async () => {
    const published = settings({
      announcement: { id: 'a1', en: '', fr: 'Bonjour', es: '', severity: 'warning', endsAt: null, publishedAt: '2026-12-01T09:00:00.000Z', showing: true, updatedBy: 'owner' },
    });
    services.publishAnnouncement.mockResolvedValue(ok(published));
    services.unpublishAnnouncement.mockResolvedValue(ok(settings()));
    renderPage();

    const section = await screen.findByRole('region', { name: 'Announcement' });
    expect(within(section).getByText('No announcement is published.')).toBeInTheDocument();
    fireEvent.click(within(section).getByRole('button', { name: 'Publish' }));
    expect(within(section).getByRole('alert')).toHaveTextContent('Write the announcement in English, French or Spanish.');

    fireEvent.change(within(section).getByLabelText('Text in French'), { target: { value: 'Bonjour' } });
    fireEvent.change(within(section).getByLabelText('Kind'), { target: { value: 'warning' } });
    const preview = within(section).getByRole('group', { name: 'Preview' });
    // Writers in English and Spanish read the French when theirs is empty; the preview is no live region
    expect(within(preview).getAllByText('Bonjour')).toHaveLength(3);
    expect(within(preview).getAllByText('Bonjour').map((text) => text.closest('[lang]')?.getAttribute('lang'))).toEqual(['fr', 'fr', 'fr']);
    expect(within(preview).queryByRole('status')).not.toBeInTheDocument();

    fireEvent.change(within(section).getByLabelText('Stop showing it on (optional)'), { target: { value: '2020-01-01T10:00' } });
    fireEvent.click(within(section).getByRole('button', { name: 'Publish' }));
    expect(within(section).getByRole('alert')).toHaveTextContent('Choose an end in the future.');
    fireEvent.change(within(section).getByLabelText('Stop showing it on (optional)'), { target: { value: '' } });
    fireEvent.click(within(section).getByRole('button', { name: 'Publish' }));

    await waitFor(() => expect(services.publishAnnouncement).toHaveBeenCalledWith({ en: '', fr: 'Bonjour', es: '', severity: 'warning' }));
    expect(await within(section).findByText(/Published .* by owner\./)).toBeInTheDocument();
    fireEvent.click(within(section).getByRole('button', { name: 'Unpublish' }));
    await waitFor(() => expect(services.unpublishAnnouncement).toHaveBeenCalledWith(''));
    expect(await screen.findByText('The announcement is unpublished.')).toBeInTheDocument();
  });

  it('sets a limit within its bounds only, resets it, and follows it at once in the app', async () => {
    const lowered = settings({ limits: [limit({ value: 3, overridden: true, updatedAt: '2026-12-01T09:00:00.000Z', updatedBy: 'owner' })] });
    services.setLimit.mockResolvedValue(ok(lowered));
    services.resetLimit.mockResolvedValue(ok(settings()));
    renderPage();

    const row = await screen.findByRole('listitem', { name: 'Devices with the writing reminder, per writer' });
    expect(within(row).getByText(/In effect: 10\. Default: 10\. Allowed: 1 to 20\./)).toBeInTheDocument();
    const field = within(row).getByLabelText('New value for “Devices with the writing reminder, per writer”');
    fireEvent.change(field, { target: { value: '21' } });
    fireEvent.click(within(row).getByRole('button', { name: 'Save' }));
    expect(within(row).getByRole('alert')).toHaveTextContent('Enter a whole number from 1 to 20.');
    expect(services.setLimit).not.toHaveBeenCalled();

    fireEvent.change(field, { target: { value: '3' } });
    fireEvent.click(within(row).getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(services.setLimit).toHaveBeenCalledWith('pushDevices', 3, ''));
    expect(await screen.findByText('“Devices with the writing reminder, per writer” is now 3.')).toBeInTheDocument();
    expect(currentAppLimits().pushDevices).toBe(3);

    const changed = screen.getByRole('listitem', { name: 'Devices with the writing reminder, per writer' });
    expect(within(changed).getByText(/Set .* by owner\./)).toBeInTheDocument();
    fireEvent.click(within(changed).getByRole('button', { name: 'Reset to default' }));
    await waitFor(() => expect(services.resetLimit).toHaveBeenCalledWith('pushDevices', ''));
  });

  it('says a refused change, and a page that could not load, in French too', async () => {
    services.setLimit.mockResolvedValue({ data: null, error: 'apiError_ADMIN_LIMIT_OUT_OF_RANGE' });
    renderPage('fr', 'light');

    const row = await screen.findByRole('listitem', { name: 'Fichier le plus lourd (images, audio, PDF, texte)' });
    expect(within(row).getByText(/En vigueur : 5 Mo\. Par défaut : 5 Mo\. Permis : de 1 Mo à 10 Mo\./)).toBeInTheDocument();
    fireEvent.change(within(row).getByRole('spinbutton'), { target: { value: '4' } });
    fireEvent.click(within(row).getByRole('button', { name: 'Enregistrer' }));
    expect(await within(row).findByRole('alert')).toHaveTextContent('Cette valeur sort des bornes de la limite.');

    services.get.mockResolvedValue({ data: null, error: 'apiError_ADMIN_ONLY' });
    renderPage('en');
    expect(await screen.findByRole('alert')).toBeInTheDocument();
  });
});
