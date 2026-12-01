import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getTranslation } from '../../utils/translations';
import ReportEntryDialog from './ReportEntryDialog';

const services = { report: vi.fn() };

vi.mock('../../hooks/useAuthenticatedService', () => ({
  useAuthenticatedService: () => services,
}));

function renderDialog(language: 'en' | 'fr' = 'en', isDark = true) {
  const onClose = vi.fn();
  render(
    <ReportEntryDialog
      entryId={42}
      username="maya"
      isDark={isDark}
      onClose={onClose}
      t={(key, params) => getTranslation(language, key, params)}
    />,
  );
  return { onClose, dialog: screen.getByRole('dialog') };
}

describe('ReportEntryDialog', () => {
  beforeEach(() => vi.clearAllMocks());

  it('asks for a reason first, then sends it with the note, and thanks the reader', async () => {
    const user = userEvent.setup();
    services.report.mockResolvedValue({ data: { entryId: 42, reason: 'violence', reportedAt: 'now' }, error: null });
    const { dialog, onClose } = renderDialog();

    expect(dialog).toHaveAccessibleName('Report this entry by maya');
    expect(dialog).toHaveAccessibleDescription(/maya is never told who reported it/);
    expect(screen.getByRole('radio', { name: 'Violence or threats' })).toHaveFocus();
    await user.click(screen.getByRole('button', { name: 'Send report' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Choose a reason.');
    expect(services.report).not.toHaveBeenCalled();

    await user.click(screen.getByRole('radio', { name: 'Violence or threats' }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    const note = screen.getByRole('textbox', { name: 'Anything the admin should know (optional)' });
    expect(note).toHaveAttribute('maxlength', '500');
    expect(note).toHaveAccessibleDescription('Up to 500 characters. Only the admin reads it.');
    await user.type(note, '  A place and a day  ');
    await user.click(screen.getByRole('button', { name: 'Send report' }));

    expect(services.report).toHaveBeenCalledWith(42, { reason: 'violence', note: 'A place and a day' }, 'entry');
    expect(await screen.findByRole('heading', { name: 'Report sent' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Thank you. An admin will look at this entry.');
    expect(screen.queryByTestId('report-support-resources')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('shows the support lines once a self-harm report is sent, in French too', async () => {
    const user = userEvent.setup();
    services.report.mockResolvedValue({ data: { entryId: 42, reason: 'self_harm', reportedAt: 'now' }, error: null });
    renderDialog('fr', false);

    await user.click(screen.getByRole('radio', { name: 'Automutilation' }));
    await user.click(screen.getByRole('button', { name: 'Envoyer le signalement' }));

    const support = await screen.findByTestId('report-support-resources');
    expect(support).toHaveTextContent('vous pouvez parler à quelqu’un dès maintenant');
    expect(within(support).getByRole('link', { name: '3114' })).toHaveAttribute('href', 'tel:3114');
    expect(services.report).toHaveBeenCalledWith(42, { reason: 'self_harm', note: null }, 'entry');
  });

  it('says why a report was refused and lets the reader cancel', async () => {
    const user = userEvent.setup();
    services.report.mockResolvedValue({ data: null, error: 'apiError_REPORT_ALREADY_SENT' });
    const { onClose } = renderDialog();

    await user.click(screen.getByRole('radio', { name: 'Spam' }));
    await user.click(screen.getByRole('button', { name: 'Send report' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('You already reported this entry.');

    services.report.mockResolvedValue({ data: null, error: null });
    await user.click(screen.getByRole('button', { name: 'Send report' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('The report could not be sent.');
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
