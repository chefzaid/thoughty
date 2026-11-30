import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { RestrictedWriter } from '../../services/api';
import { getTranslation } from '../../utils/translations';
import ModerationPage from './ModerationPage';

const services = { listCases: vi.fn(), decide: vi.fn(), listRestrictedWriters: vi.fn(), lift: vi.fn() };

vi.mock('../../hooks/useAuthenticatedService', () => ({
  useAuthenticatedService: () => services,
}));

const suspended: RestrictedWriter = {
  id: 5,
  username: 'maya',
  sharingSuspendedUntil: '2099-12-29T22:59:59.000Z',
  sharingBannedAt: null,
  restrictionCase: {
    action: 'suspend',
    entryId: 42,
    entryDate: '2026-11-20',
    entryTitle: 'Out loud',
    reason: 'violence',
    decidedAt: '2026-11-28T10:00:00.000Z',
  },
};

const banned: RestrictedWriter = {
  id: 6,
  username: 'lena',
  sharingSuspendedUntil: null,
  sharingBannedAt: '2026-11-27T10:00:00.000Z',
  restrictionCase: { ...suspended.restrictionCase!, action: 'ban', entryTitle: null, reason: null },
};

function renderPage(language: 'en' | 'fr' = 'en') {
  return render(<ModerationPage theme="light" language={language} t={(key, params) => getTranslation(language, key, params)} />);
}

describe('RestrictedWriters', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    services.listCases.mockResolvedValue({ data: { cases: [] }, error: null });
    services.listRestrictedWriters.mockResolvedValue({ data: { writers: [suspended, banned] }, error: null });
    services.lift.mockResolvedValue({ data: { writerId: 5, lifted: ['suspension'], liftedAt: 'now' }, error: null });
  });

  it('lists who is restricted, how, until when and from which decision, and says hidden entries stay hidden', async () => {
    renderPage();

    const section = await screen.findByRole('region', { name: 'Restricted writers' });
    expect(section).toHaveTextContent('Entries moderation hid or removed stay hidden: lifting does not bring them back.');
    const maya = await within(section).findByRole('listitem', { name: 'maya' });
    expect(maya).toHaveTextContent(/Sharing suspended until Dec 29, 2099/);
    expect(maya).toHaveTextContent(/Suspended on Nov 28, 2026, .* for “Out loud”\. Reason: Violence or threats\./);
    const lena = within(section).getByRole('listitem', { name: 'lena' });
    expect(lena).toHaveTextContent(/Banned from sharing since Nov 27, 2026/);
    expect(lena).toHaveTextContent(/Banned on Nov 28, 2026, .* for the entry of November 20, 2026\./);
  });

  it('lifts only with a note, then takes the writer off the list and says so', async () => {
    renderPage();
    const maya = await screen.findByRole('listitem', { name: 'maya' });

    fireEvent.click(within(maya).getByRole('button', { name: 'Lift restriction' }));
    const note = within(maya).getByRole('textbox', { name: 'Why lift it (required)' });
    await waitFor(() => expect(note).toHaveFocus());
    expect(note).toHaveAccessibleDescription(/maya is told their public sharing is restored; entries hidden by moderation stay hidden\./);
    fireEvent.change(note, { target: { value: '   ' } });
    fireEvent.click(within(maya).getByRole('button', { name: 'Lift restriction' }));
    expect(within(maya).getByRole('alert')).toHaveTextContent('Write a note saying why.');
    expect(note).toHaveAttribute('aria-invalid', 'true');
    expect(services.lift).not.toHaveBeenCalled();

    fireEvent.change(note, { target: { value: '  Appeal by message upheld ' } });
    fireEvent.click(within(maya).getByRole('button', { name: 'Lift restriction' }));

    await waitFor(() => expect(services.lift).toHaveBeenCalledWith(5, 'Appeal by message upheld'));
    await waitFor(() => expect(screen.queryByRole('listitem', { name: 'maya' })).not.toBeInTheDocument());
    expect(screen.getByRole('status')).toHaveTextContent('maya may share again.');
    expect(screen.getByRole('listitem', { name: 'lena' })).toBeInTheDocument();
  });

  it('keeps the writer with the API’s reason when the lift fails, and closes the form on cancel', async () => {
    services.lift.mockResolvedValueOnce({ data: null, error: 'moderationLiftError' });
    renderPage();
    const lena = await screen.findByRole('listitem', { name: 'lena' });

    fireEvent.click(within(lena).getByRole('button', { name: 'Lift restriction' }));
    fireEvent.change(within(lena).getByRole('textbox'), { target: { value: 'Banned by mistake' } });
    fireEvent.click(within(lena).getByRole('button', { name: 'Lift restriction' }));
    expect(await within(lena).findByRole('alert')).toHaveTextContent('The restriction could not be lifted.');

    fireEvent.click(within(lena).getByRole('button', { name: 'Cancel' }));
    expect(within(lena).queryByRole('textbox')).not.toBeInTheDocument();
    fireEvent.click(within(lena).getByRole('button', { name: 'Lift restriction' }));
    expect(within(lena).getByRole('textbox')).toHaveValue('');
  });

  it('drops a writer someone else already lifted, saying why, in French', async () => {
    services.lift.mockResolvedValueOnce({ data: null, error: 'apiError_MODERATION_NOTHING_TO_LIFT' });
    services.listRestrictedWriters.mockResolvedValue({
      data: { writers: [{ ...suspended, restrictionCase: null }, { ...banned, restrictionCase: { ...banned.restrictionCase!, entryId: null, entryDate: null } }] },
      error: null,
    });
    renderPage('fr');

    const maya = await screen.findByRole('listitem', { name: 'maya' });
    expect(maya).toHaveTextContent('Aucune décision n’est consignée pour cette restriction.');
    expect(screen.getByRole('listitem', { name: 'lena' })).toHaveTextContent(/Exclu le .* pour une entrée supprimée depuis\./);
    fireEvent.click(within(maya).getByRole('button', { name: 'Lever la restriction' }));
    fireEvent.change(within(maya).getByRole('textbox', { name: 'Pourquoi la lever (obligatoire)' }), { target: { value: 'Appel accepté' } });
    fireEvent.click(within(maya).getByRole('button', { name: 'Lever la restriction' }));

    await waitFor(() => expect(screen.queryByRole('listitem', { name: 'maya' })).not.toBeInTheDocument());
    expect(screen.getByRole('status')).toHaveTextContent('Cet auteur peut déjà partager');
  });

  it('says when no one is restricted, and lets the admin try again after a failure', async () => {
    services.listRestrictedWriters
      .mockResolvedValueOnce({ data: null, error: null })
      .mockResolvedValueOnce({ data: { writers: [] }, error: null });
    renderPage();

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('The restricted writers could not be loaded.');
    fireEvent.click(within(alert).getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('No writer is suspended or banned from sharing.')).toBeInTheDocument();
  });
});
