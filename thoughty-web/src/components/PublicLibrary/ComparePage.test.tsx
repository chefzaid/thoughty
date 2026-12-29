import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { DisplayLanguageContext } from '../../contexts/displayLanguage';
import { getTranslation, type Language } from '../../utils/translations';
import ComparePage, { type CompareTarget } from './ComparePage';

const translator = (lang: Language) => (key: string, params?: Record<string, string | number>) => getTranslation(lang, key, params);

function renderCompare(target: CompareTarget, { language = 'en' as Language, isAuthenticated = false } = {}) {
  const onSignUp = vi.fn();
  const onOpenImport = vi.fn();
  const onOpenMemoir = vi.fn();
  const onBackHome = vi.fn();
  render(
    <DisplayLanguageContext.Provider value={language}>
      <ComparePage
        target={target}
        theme="dark"
        language={language}
        isAuthenticated={isAuthenticated}
        t={translator(language)}
        onSignUp={onSignUp}
        onOpenImport={onOpenImport}
        onOpenMemoir={onOpenMemoir}
        onBackHome={onBackHome}
      />
    </DisplayLanguageContext.Provider>,
  );
  return { onSignUp, onOpenImport, onOpenMemoir, onBackHome };
}

describe('ComparePage', () => {
  it('renders the Day One comparison table and sends signed-in writers to the Day One importer', async () => {
    const user = userEvent.setup();
    const { onOpenImport } = renderCompare('dayOne', { isAuthenticated: true });

    expect(screen.getByRole('heading', { level: 1, name: 'Thoughty vs Day One' })).toBeInTheDocument();
    const table = screen.getByRole('table', { name: 'Side-by-side comparison of Thoughty and Day One' });
    expect(within(table).getAllByRole('row')).toHaveLength(7);
    expect(within(table).getByRole('rowheader', { name: 'Privacy and ownership' })).toBeInTheDocument();
    expect(within(table).getByRole('rowheader', { name: 'AI handling' })).toBeInTheDocument();
    expect(within(table).getByRole('rowheader', { name: 'Pricing' })).toBeInTheDocument();

    const buttons = screen.getAllByRole('button', { name: 'Open the Day One importer' });
    await user.click(buttons[0]!);
    expect(onOpenImport).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('link', { name: 'See how Thoughty imports Day One archives step by step' }))
      .toHaveAttribute('href', '/help/importing-and-exporting/import-day-one');
    expect(screen.getByRole('link', { name: 'Thoughty vs Storyworth' })).toHaveAttribute('href', '/compare/storyworth');
    expect(screen.getByRole('link', { name: 'Thoughty vs Rosebud' })).toHaveAttribute('href', '/compare/rosebud');
  });

  it('renders Storyworth in French with localized links and opens the memoir when signed in', async () => {
    const user = userEvent.setup();
    const { onOpenMemoir } = renderCompare('storyworth', { language: 'fr', isAuthenticated: true });

    expect(screen.getByRole('heading', { level: 1, name: 'Thoughty vs Storyworth' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Découvrir d’abord les 52 questions de mémoires' }))
      .toHaveAttribute('href', '/fr/memoir-questions');
    expect(screen.getByRole('link', { name: 'Thoughty vs Day One' })).toHaveAttribute('href', '/fr/compare/day-one');

    await user.click(screen.getAllByRole('button', { name: 'Ouvrir vos mémoires' })[0]!);
    expect(onOpenMemoir).toHaveBeenCalledTimes(1);
  });

  it('renders Rosebud in Spanish and routes signed-out visitors to sign up', async () => {
    const user = userEvent.setup();
    const { onSignUp } = renderCompare('rosebud', { language: 'es', isAuthenticated: false });

    expect(screen.getByRole('heading', { level: 1, name: 'Thoughty vs Rosebud' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Explorar las plantillas de diario gratuitas' }))
      .toHaveAttribute('href', '/es/journal-templates');

    await user.click(screen.getAllByRole('button', { name: 'Empezar tu diario privado' })[0]!);
    expect(onSignUp).toHaveBeenCalledTimes(1);
  });
});
