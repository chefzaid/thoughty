import '@testing-library/jest-dom/vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { beforeAll, describe, expect, it, vi } from 'vitest';

import { getTranslation, type Language } from '../../utils/translations';
import { loadHelpContent } from '../../help/content';
import HelpCentrePage from './HelpCentrePage';

function Address() {
  const location = useLocation();
  return <div data-testid="address">{location.pathname + location.search}</div>;
}

function renderHelp(path: string, { language = 'en' as Language, isAuthenticated = false } = {}) {
  const onOpenJournal = vi.fn();
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route
          path="*"
          element={(
            <>
              <HelpCentrePage
                theme="light"
                t={(key, params) => getTranslation(language, key, params)}
                language={language}
                isAuthenticated={isAuthenticated}
                onOpenJournal={onOpenJournal}
              />
              <Address />
            </>
          )}
        />
      </Routes>
    </MemoryRouter>,
  );
  return { onOpenJournal, address: () => screen.getByTestId('address').textContent };
}

describe('HelpCentrePage', () => {
  // Every language's articles loaded once ahead, so no test waits on their first import on a busy machine
  beforeAll(async () => {
    await Promise.all([loadHelpContent('en'), loadHelpContent('fr'), loadHelpContent('es')]);
  });

  it('opens on a search and every topic, with how many articles each has', async () => {
    renderHelp('/help');

    expect(await screen.findByRole('heading', { level: 1, name: 'How can we help?' })).toBeInTheDocument();
    await waitFor(() => expect(document.title).toBe('Help center · Thoughty'));
    const topics = within(screen.getByRole('region', { name: 'Topics' })).getAllByRole('listitem');
    expect(topics).toHaveLength(15);
    expect(topics[0]).toHaveTextContent('Getting started');
    expect(topics[0]).toHaveTextContent('3 articles');
    expect(topics[14]).toHaveTextContent('Troubleshooting and questions');
    expect(topics[14]).toHaveTextContent('12 articles');
    expect(screen.getByRole('link', { name: 'Writing and the journal' })).toHaveAttribute('href', '/help/writing');
    expect(screen.getByRole('link', { name: 'Sign In' })).toHaveAttribute('href', '/login');
    expect(screen.getByRole('link', { name: 'Français' })).toHaveAttribute('href', '/fr/help');
    expect(screen.getByRole('link', { name: 'Español' })).toHaveAttribute('href', '/es/help');
  });

  it('searches as you type, keeps the search in the address and says when nothing matches', async () => {
    const user = userEvent.setup();
    const { address } = renderHelp('/help');
    const search = await screen.findByRole('searchbox', { name: 'Search the help center' });

    await user.type(search, 'recycle');
    const results = screen.getByRole('region', { name: 'Search results' });
    expect(within(results).getAllByRole('link')[0]).toHaveTextContent('Delete, undo and restore entries');
    expect(screen.getByRole('status')).toHaveTextContent(/articles? found/);
    expect(address()).toBe('/help?q=recycle');

    await user.clear(search);
    await user.type(search, 'spaceship');
    expect(screen.queryByRole('region', { name: 'Search results' })).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('No article matches “spaceship”.');

    await user.clear(search);
    expect(address()).toBe('/help');
    expect(screen.getByRole('status')).toHaveTextContent('');
  });

  it('searches the French articles without the accents', async () => {
    const user = userEvent.setup();
    renderHelp('/fr/help?q=dictee', { language: 'fr' });

    const results = await screen.findByRole('region', { name: 'Résultats de la recherche' });
    expect(within(results).getAllByRole('link')[0]).toHaveTextContent('Dicter au lieu de taper');
    expect(within(results).getAllByRole('link')[0]).toHaveAttribute('href', '/fr/help/writing/dictation');
    expect(screen.getByRole('status')).toHaveTextContent('3 articles trouvés');
    expect(screen.getByRole('link', { name: 'English' })).toHaveAttribute('href', '/help?lang=en');

    await user.click(within(results).getAllByRole('link')[0] as HTMLElement);
    expect(await screen.findByRole('heading', { level: 1, name: 'Dicter au lieu de taper' })).toBeInTheDocument();
  });

  it('searches the Spanish articles without the accents, and offers the other two languages', async () => {
    const user = userEvent.setup();
    renderHelp('/es/help?q=contrasena', { language: 'es' });

    const results = await screen.findByRole('region', { name: 'Resultados de la búsqueda' });
    const first = within(results).getAllByRole('link')[0] as HTMLElement;
    expect(first).toHaveAttribute('href', expect.stringMatching(/^\/es\/help\//));
    expect(screen.getByRole('link', { name: 'English' })).toHaveAttribute('href', '/help?lang=en');
    expect(screen.getByRole('link', { name: 'Français' })).toHaveAttribute('href', '/fr/help');
    expect(screen.queryByRole('link', { name: 'Español' })).not.toBeInTheDocument();

    await user.clear(screen.getByRole('searchbox'));
    await user.type(screen.getByRole('searchbox'), 'dictado');
    await user.click(within(screen.getByRole('region', { name: 'Resultados de la búsqueda' })).getAllByRole('link')[0] as HTMLElement);
    expect(await screen.findByRole('heading', { level: 1, name: 'Dictar en lugar de escribir' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /./ })).toHaveAttribute('src', expect.stringMatching(/^\/help-screenshots\/es\//));
  });

  it('shows a topic with its text and articles', async () => {
    renderHelp('/help/writing');
    expect(await screen.findByRole('heading', { level: 1, name: 'Writing and the journal' })).toBeInTheDocument();
    const trail = screen.getByRole('navigation', { name: 'You are here' });
    expect(within(trail).getByRole('link', { name: 'Help center' })).toHaveAttribute('href', '/help');
    expect(within(trail).getByText('Writing and the journal')).toHaveAttribute('aria-current', 'page');
    expect(within(screen.getByRole('region', { name: 'Articles' })).getAllByRole('link')).toHaveLength(14);
    await waitFor(() => expect(document.title).toBe('Writing and the journal · Help center · Thoughty'));
  });


  it('shows an article: steps, screenshots, tips, limits, related articles, and a way into the app for a visitor', async () => {
    renderHelp('/help/writing/recycle-bin');

    expect(await screen.findByRole('heading', { level: 1, name: 'Delete, undo and restore entries' })).toBeInTheDocument();
    expect(screen.getByText('Deleted entries wait 30 days in the recycle bin, where you can bring them back.')).toBeInTheDocument();
    const picture = screen.getByRole('img', { name: /The recycle bin with one deleted entry/ });
    expect(picture).toHaveAttribute('src', '/help-screenshots/en/recycle-bin.webp');
    expect(screen.getByText('The recycle bin. Each entry says which diary it returns to.')).toBeInTheDocument();
    const restore = screen.getByRole('region', { name: 'Restore from the recycle bin' });
    expect(within(restore).getAllByRole('listitem')[2]).toHaveTextContent('Press Restore. The entry goes back');
    expect(within(restore).getByText('Restore', { selector: 'strong' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Tips' })).toHaveTextContent('Select');
    expect(screen.getByRole('region', { name: 'Good to know' })).toHaveTextContent('After 30 days');
    expect(within(screen.getByRole('region', { name: 'Related articles' })).getByRole('link', { name: 'Keep separate diaries' }))
      .toHaveAttribute('href', '/help/diaries-and-tags/diaries');
    expect(screen.getByRole('link', { name: 'Sign in to open this in Thoughty' })).toHaveAttribute('href', '/login');
    expect(screen.getByRole('link', { name: 'Write to us' })).toHaveAttribute('href', '/contact');
    expect(screen.getByRole('link', { name: 'Français' })).toHaveAttribute('href', '/fr/help/writing/recycle-bin');
    await waitFor(() => expect(document.title).toBe('Delete, undo and restore entries · Help center · Thoughty'));
    expect(document.head.querySelector('meta[name="description"]')).toHaveAttribute('content', 'Deleted entries wait 30 days in the recycle bin, where you can bring them back.');
  });

  it('opens the feature itself for a signed-in writer, who can go back to the journal', async () => {
    const user = userEvent.setup();
    const { onOpenJournal } = renderHelp('/help/diaries-and-tags/tags', { isAuthenticated: true });

    expect(await screen.findByRole('link', { name: 'Open this in Thoughty' })).toHaveAttribute('href', '/tags');
    expect(screen.queryByRole('link', { name: 'Sign In' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Back to your journal' }));
    expect(onOpenJournal).toHaveBeenCalled();
  });

  it('opens a public page for a visitor as it is', async () => {
    renderHelp('/help/getting-started/create-account');
    expect(await screen.findByRole('link', { name: 'Open this in Thoughty' })).toHaveAttribute('href', '/register');
  });

  it.each(['/help/writing/nothing-here', '/help/nowhere', '/help/writing/composer/extra'])('says %s does not exist', async (path) => {
    renderHelp(path);
    expect(await screen.findByRole('heading', { level: 1, name: 'This help page does not exist' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go to the help center' })).toHaveAttribute('href', '/help');
  });

  it('links a privacy article to the sections of the Privacy Policy that say more, in its language', async () => {
    renderHelp('/help/privacy-and-account/what-is-encrypted');
    expect(await screen.findByRole('link', { name: 'Where your data is hosted' })).toHaveAttribute('href', '/privacy#privacy-hosting');
    expect(screen.getByRole('link', { name: 'Every service that receives your data, and what it receives' })).toHaveAttribute(
      'href',
      '/privacy#privacy-processors',
    );
  });

  it('links the French article to the French Privacy Policy', async () => {
    renderHelp('/fr/help/privacy-and-account/delete-account', { language: 'fr' });
    expect(await screen.findByRole('link', { name: 'Combien de temps Thoughty garde chaque type de données' })).toHaveAttribute(
      'href',
      '/fr/privacy#privacy-retention',
    );
  });

  it('links the Spanish article to the Spanish Privacy Policy', async () => {
    renderHelp('/es/help/privacy-and-account/delete-account', { language: 'es' });
    expect(await screen.findByRole('link', { name: 'Cuánto tiempo guarda Thoughty cada tipo de dato' })).toHaveAttribute(
      'href',
      '/es/privacy#privacy-retention',
    );
  });
});
