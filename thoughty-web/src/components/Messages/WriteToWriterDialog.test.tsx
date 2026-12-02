import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { createTestQueryClient } from '../../test/queryClient';
import { getTranslation } from '../../utils/translations';
import WriteToWriterDialog from './WriteToWriterDialog';

const services = { writeTo: vi.fn() };

vi.mock('../../hooks/useAuthenticatedService', () => ({
  useAuthenticatedService: () => services,
}));

function LocationProbe() {
  const location = useLocation();
  return <output data-testid="location">{`${location.pathname}${location.search}`}</output>;
}

function renderDialog(language: 'en' | 'fr' = 'en', isDark = false) {
  const onClose = vi.fn();
  render(
    <MemoryRouter initialEntries={['/feed']}>
      <QueryClientProvider client={createTestQueryClient()}>
        <Routes>
          <Route
            path="*"
            element={(
              <>
                <WriteToWriterDialog
                  writer={{ id: 2, username: 'maya' }}
                  isDark={isDark}
                  onClose={onClose}
                  t={(key, params) => getTranslation(language, key, params)}
                />
                <LocationProbe />
              </>
            )}
          />
        </Routes>
      </QueryClientProvider>
    </MemoryRouter>,
  );
  return { onClose };
}

describe('WriteToWriterDialog', () => {
  beforeEach(() => vi.clearAllMocks());

  it('says a message may go as a request, sends it and opens the conversation', async () => {
    services.writeTo.mockResolvedValue({ data: { id: 7 }, error: null });
    const { onClose } = renderDialog();

    const dialog = screen.getByRole('dialog', { name: 'Write to maya' });
    expect(dialog).toHaveAccessibleDescription(/this goes as a message request/);
    const field = screen.getByRole('textbox', { name: 'Your message' });
    expect(field).toHaveFocus();
    await userEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Write a message first.');
    expect(services.writeTo).not.toHaveBeenCalled();

    await userEvent.type(field, '  Your river walk moved me  ');
    await userEvent.click(screen.getByRole('button', { name: 'Send' }));

    // The conversation opens once the send resolves, which React may render after the click returns
    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('/messages?conversation=7'));
    expect(services.writeTo).toHaveBeenCalledWith(2, 'Your river walk moved me');
    expect(onClose).toHaveBeenCalled();
  });

  it('answers a writer who cannot get it the same whatever the reason, in French, and passes other reasons on', async () => {
    services.writeTo.mockResolvedValueOnce({ data: null, error: 'apiError_USER_NOT_FOUND' });
    const { onClose } = renderDialog('fr', true);

    await userEvent.type(screen.getByRole('textbox', { name: 'Votre message' }), 'Bonjour');
    await userEvent.click(screen.getByRole('button', { name: 'Envoyer' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Vous ne pouvez pas écrire à maya pour l’instant.');

    services.writeTo.mockResolvedValueOnce({ data: null, error: 'apiError_MESSAGE_REQUEST_PENDING' });
    await userEvent.click(screen.getByRole('button', { name: 'Envoyer' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Votre demande de message attend encore');

    services.writeTo.mockResolvedValueOnce({ data: null, error: null });
    await userEvent.click(screen.getByRole('button', { name: 'Envoyer' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Votre message n’a pas pu être envoyé.');
    expect(onClose).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole('button', { name: 'Annuler' }));
    expect(onClose).toHaveBeenCalled();
  });
});
