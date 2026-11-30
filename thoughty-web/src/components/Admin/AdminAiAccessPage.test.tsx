import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getTranslation } from '../../utils/translations';
import AdminAiAccessPage from './AdminAiAccessPage';

const services = { listDisabled: vi.fn(), lookupWriter: vi.fn(), setAccess: vi.fn() };

vi.mock('../../hooks/useAuthenticatedService', () => ({
  useAuthenticatedService: () => services,
}));

const LENA = { id: 8, username: 'lena', aiDisabledAt: '2026-11-28T10:00:00.000Z', note: 'Scripted requests', disabledBy: 'owner' };

function renderPage(path = '/admin/ai-access', language: 'en' | 'fr' = 'en') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AdminAiAccessPage language={language} t={(key, params) => getTranslation(language, key, params)} />
    </MemoryRouter>,
  );
}

describe('AdminAiAccessPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    services.listDisabled.mockResolvedValue({ data: { writers: [LENA] }, error: null });
    services.lookupWriter.mockResolvedValue({ data: { id: 7, username: 'maya', aiDisabledAt: null }, error: null });
    services.setAccess.mockResolvedValue({ data: { writerId: 7, username: 'maya', enabled: false, changedAt: '2026-11-30T09:00:00.000Z' }, error: null });
  });

  it('finds a writer and turns AI off for them with a required note', async () => {
    renderPage();
    const find = screen.getByRole('region', { name: 'Find a writer' });

    fireEvent.click(within(find).getByRole('button', { name: 'Find' }));
    expect(within(find).getByRole('alert')).toHaveTextContent('Enter a username or an id.');
    expect(services.lookupWriter).not.toHaveBeenCalled();
    fireEvent.change(within(find).getByRole('textbox', { name: 'Username or id' }), { target: { value: ' maya ' } });
    fireEvent.click(within(find).getByRole('button', { name: 'Find' }));
    await waitFor(() => expect(services.lookupWriter).toHaveBeenCalledWith('maya'));
    expect(await within(find).findByText('Id 7 · AI on')).toBeInTheDocument();

    fireEvent.click(within(find).getByRole('button', { name: 'Turn AI off' }));
    const note = within(find).getByRole('textbox', { name: 'Why (required)' });
    expect(note).toHaveFocus();
    fireEvent.click(within(find).getByRole('button', { name: 'Turn AI off' }));
    expect(within(find).getByRole('alert')).toHaveTextContent('Write a note that says why.');
    fireEvent.change(note, { target: { value: ' Abuse ' } });
    fireEvent.click(within(find).getByRole('button', { name: 'Turn AI off' }));

    await waitFor(() => expect(services.setAccess).toHaveBeenCalledWith(7, false, 'Abuse'));
    expect(await screen.findByRole('status')).toHaveTextContent('AI is off for maya.');
    expect(within(find).getByText(/AI off since/)).toBeInTheDocument();
    expect(within(find).getByRole('button', { name: 'Turn AI back on' })).toBeInTheDocument();
    expect(services.listDisabled).toHaveBeenCalledTimes(2);
  });

  it('lists the writers with AI off with the note, and turns it back on, or says why it could not', async () => {
    services.setAccess
      .mockResolvedValueOnce({ data: null, error: 'apiError_ADMIN_AI_ACCESS_UNCHANGED' })
      .mockResolvedValueOnce({ data: { writerId: 8, username: 'lena', enabled: true, changedAt: '2026-11-30T09:00:00.000Z' }, error: null });
    renderPage();
    const list = await screen.findByRole('region', { name: 'Writers with AI off' });
    const lena = await within(list).findByRole('listitem');
    expect(lena).toHaveTextContent('owner: “Scripted requests”');

    fireEvent.click(within(lena).getByRole('button', { name: 'Turn AI back on' }));
    fireEvent.change(within(lena).getByRole('textbox'), { target: { value: 'Appeal' } });
    fireEvent.click(within(lena).getByRole('button', { name: 'Turn AI back on' }));
    expect(await within(lena).findByRole('alert')).toHaveTextContent('AI is already so for this writer');

    services.listDisabled.mockResolvedValue({ data: { writers: [] }, error: null });
    fireEvent.click(within(lena).getByRole('button', { name: 'Turn AI back on' }));
    expect(await screen.findByText('No writer has AI turned off.')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('AI is back on for lena.');
  });

  it('looks up the writer the address names, and says when none has it', async () => {
    services.lookupWriter.mockResolvedValueOnce({ data: null, error: 'apiError_ADMIN_WRITER_NOT_FOUND' });
    renderPage('/admin/ai-access?writer=99', 'fr');

    expect(screen.getByRole('textbox', { name: 'Nom d’utilisateur ou identifiant' })).toHaveValue('99');
    await waitFor(() => expect(services.lookupWriter).toHaveBeenCalledWith('99'));
    expect(await screen.findByText('Aucun auteur n’a ce nom d’utilisateur ou cet identifiant.')).toBeInTheDocument();
  });

  it('cancels a note, shows a note whose admin is gone, and offers to try again', async () => {
    services.listDisabled
      .mockResolvedValueOnce({ data: null, error: null })
      .mockResolvedValue({ data: { writers: [{ ...LENA, disabledBy: null }] }, error: null });
    renderPage();
    expect(await screen.findByText('The writers with AI off could not be loaded.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    const lena = await screen.findByRole('listitem');
    expect(lena).toHaveTextContent('“Scripted requests”');

    fireEvent.click(within(lena).getByRole('button', { name: 'Turn AI back on' }));
    fireEvent.click(within(lena).getByRole('button', { name: 'Cancel' }));
    expect(within(lena).queryByRole('textbox')).not.toBeInTheDocument();
    services.setAccess.mockResolvedValueOnce({ data: null, error: null });
    fireEvent.click(within(lena).getByRole('button', { name: 'Turn AI back on' }));
    fireEvent.change(within(lena).getByRole('textbox'), { target: { value: 'n' } });
    fireEvent.click(within(lena).getByRole('button', { name: 'Turn AI back on' }));
    expect(await within(lena).findByRole('alert')).toHaveTextContent('AI access could not be changed.');
  });
});
