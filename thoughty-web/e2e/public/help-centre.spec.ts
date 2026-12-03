import AxeBuilder from '../support/axe';
import { setupMockApp } from '../support/mockApp';
import { expect, test, type Page } from '../support/test';

const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function expectAccessible(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  expect(results.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target.join(' ')) }))).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
}

/** Whether the article's screenshots have loaded from the app's own origin. */
async function expectScreenshotsLoaded(page: Page) {
  const figures = page.getByRole('figure');
  await expect(figures.first()).toBeVisible();
  for (const image of await page.locator('figure img').all()) {
    await image.scrollIntoViewIfNeeded();
    await expect.poll(() => image.evaluate((element: HTMLImageElement) => element.complete && element.naturalWidth > 0)).toBe(true);
  }
}

test.describe('Help center', () => {
  test('a visitor finds an article by searching, follows its links and reads it in French', async ({ page }) => {
    await setupMockApp(page);
    await page.goto('/');
    await expect(page.getByRole('navigation', { name: 'Page sections' }).getByRole('link', { name: 'Help' })).toHaveAttribute('href', '/help');
    await page.getByRole('contentinfo').getByRole('link', { name: 'Help center' }).click();

    await expect(page).toHaveURL(/\/help$/);
    await expect(page.getByRole('heading', { level: 1, name: 'How can we help?' })).toBeVisible();
    await expect(page).toHaveTitle('Help center · Thoughty');
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/help$/);

    await page.getByRole('searchbox', { name: 'Search the help center' }).fill('restore');
    const results = page.getByRole('region', { name: 'Search results' });
    await expect(page.getByRole('status').filter({ hasText: 'found' })).toBeVisible();
    await results.getByRole('link', { name: 'Delete, undo and restore entries' }).click();

    await expect(page).toHaveURL(/\/help\/writing\/recycle-bin$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Delete, undo and restore entries' })).toBeVisible();
    await expect(page).toHaveTitle('Delete, undo and restore entries · Help center · Thoughty');
    await expectScreenshotsLoaded(page);

    await page.getByRole('region', { name: 'Related articles' }).getByRole('link', { name: 'Keep separate diaries' }).click();
    await expect(page).toHaveURL(/\/help\/diaries-and-tags\/diaries$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Keep separate diaries' })).toBeVisible();
    await expect(page.getByRole('img', { name: /The Manage Diaries page/ })).toHaveAttribute('src', '/help-screenshots/en/diaries-page.webp');

    // The address keeps the page in the other language
    await page.getByRole('link', { name: 'Français' }).click();
    await expect(page).toHaveURL(/\/fr\/help\/diaries-and-tags\/diaries$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Tenir des journaux séparés' })).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
    await expect(page.getByRole('img', { name: /La page Gérer les journaux/ })).toHaveAttribute('src', '/help-screenshots/fr/diaries-page.webp');

    // A visitor signs in before the app opens
    await page.getByRole('link', { name: 'Se connecter pour l’ouvrir dans Thoughty' }).click();
    await expect(page).toHaveURL(/\/login$/);
  });

  test('a signed-in writer opens it from the menu and goes from an article to the feature', async ({ page }) => {
    await setupMockApp(page, { startAuthenticated: true, config: { theme: 'light' } });
    await page.goto('/journal');
    await page.getByRole('navigation').getByRole('link', { name: 'Help' }).click();

    await expect(page.getByRole('heading', { level: 1, name: 'How can we help?' })).toBeVisible();
    await page.getByRole('link', { name: 'Diaries and tags' }).click();
    await expect(page).toHaveURL(/\/help\/diaries-and-tags$/);
    await page.getByRole('region', { name: 'Articles' }).getByRole('link', { name: 'Organize with tags' }).click();
    await expectScreenshotsLoaded(page);

    await page.getByRole('link', { name: 'Open this in Thoughty' }).click();
    await expect(page).toHaveURL(/\/tags$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Tags' })).toBeVisible();
  });

  test('a writer whose settings say French is sent to the French help center, and can go back to the journal', async ({ page }) => {
    await setupMockApp(page, { startAuthenticated: true, config: { language: 'fr' } });
    await page.goto('/help/writing/dictation');

    await expect(page).toHaveURL(/\/fr\/help\/writing\/dictation$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Dicter au lieu de taper' })).toBeVisible();
    await page.getByRole('button', { name: 'Retour à votre journal' }).click();
    await expect(page).toHaveURL(/\/journal/);
  });

  test('a writer whose settings say Spanish reads the help center in Spanish, from search to the Privacy Policy', async ({ page }) => {
    await setupMockApp(page, { startAuthenticated: true, config: { language: 'es' } });
    await page.goto('/help');
    await expect(page).toHaveURL(/\/es\/help$/);
    await expect(page.getByRole('heading', { level: 1, name: '¿Cómo podemos ayudarte?' })).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'es');
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/es\/help$/);
    await expect(page.locator('link[rel="alternate"][hreflang="es"]')).toHaveAttribute('href', /\/es\/help$/);

    // Without the accents, and by another form of the word
    await page.getByRole('searchbox', { name: 'Buscar en el centro de ayuda' }).fill('capsulas del tiempo');
    await page.getByRole('region', { name: 'Resultados de la búsqueda' }).getByRole('link', { name: 'Escribir a tu yo del futuro con una cápsula del tiempo' }).click();
    await expect(page).toHaveURL(/\/es\/help\/highlights-and-memories\/time-capsules$/);
    await expectScreenshotsLoaded(page);
    await expect(page.getByRole('img', { name: /Una cápsula del tiempo sellada/ })).toHaveAttribute('src', '/help-screenshots/es/time-capsule-sealed-card.webp');

    await page.goto('/es/help/privacy-and-account/what-is-encrypted');
    await expect(page.getByRole('link', { name: 'Dónde se alojan tus datos' })).toHaveAttribute('href', '/es/privacy#privacy-hosting');
    await expect(page.getByRole('link', { name: 'Français' })).toHaveAttribute('href', '/fr/help/privacy-and-account/what-is-encrypted');

    // English, asked for, wins over the settings: on the article, the pages after it, and a reload
    await page.getByRole('link', { name: 'English' }).click();
    await expect(page).toHaveURL(/\/help\/privacy-and-account\/what-is-encrypted\?lang=en$/);
    await expect(page.getByRole('heading', { level: 1, name: 'What is encrypted, and what is not' })).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await page.getByRole('navigation', { name: 'You are here' }).getByRole('link', { name: 'Privacy, security and account' }).click();
    await expect(page).toHaveURL(/\/help\/privacy-and-account$/);
    await page.reload();
    await expect(page.getByRole('heading', { level: 1, name: 'Privacy, security and account' })).toBeVisible();
    await expect(page).toHaveURL(/\/help\/privacy-and-account$/);

    await page.getByRole('link', { name: 'Español' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Privacidad, seguridad y cuenta' })).toBeVisible();
    await page.goto('/help');
    await expect(page).toHaveURL(/\/es\/help$/);
  });

  test('finds articles of every kind in Spanish, with their Spanish screenshots', async ({ page }) => {
    await setupMockApp(page);
    await page.goto('/es/help/sharing-and-social');
    await expect(page.getByRole('heading', { level: 1, name: 'Compartir, feed y social' })).toBeVisible();
    await page.getByRole('region', { name: 'Artículos' }).getByRole('link', { name: 'Compartir una entrada con personas seleccionadas' }).click();
    await expectScreenshotsLoaded(page);
    await expect(page.getByRole('img', { name: /La ventana Compartir con personas seleccionadas/ })).toHaveAttribute('src', '/help-screenshots/es/audience-dialog.webp');

    await page.goto('/es/help?q=OpenRouter rechazó esta clave de API.');
    await page.getByRole('region', { name: 'Resultados de la búsqueda' }).getByRole('link', { name: 'Las funciones de IA faltan o no responden' }).click();
    await expect(page).toHaveURL(/\/es\/help\/troubleshooting\/ai-not-available$/);
    await page.getByRole('region', { name: 'Artículos relacionados' }).getByRole('link', { name: 'Mantener un diario lejos de la IA' }).click();
    await expect(page.getByRole('img', { name: /La ventana ¿Enviar esto a la IA\?/ })).toHaveAttribute('src', '/help-screenshots/es/ai-consent-dialog.webp');

    await page.goto('/es/help/books-and-memoir/book-versions');
    await expectScreenshotsLoaded(page);
    await expect(page.getByRole('img', { name: /El Historial de versiones/ })).toHaveAttribute('src', '/help-screenshots/es/book-versions.webp');
  });

  test('finds the search, memories and stats articles, with their screenshots, in both languages', async ({ page }) => {
    await setupMockApp(page);
    await page.goto('/help?q=time capsule');
    await page.getByRole('region', { name: 'Search results' }).getByRole('link', { name: 'Write to your future self with a time capsule' }).click();
    await expect(page).toHaveURL(/\/help\/highlights-and-memories\/time-capsules$/);
    await expectScreenshotsLoaded(page);
    await expect(page.getByRole('img', { name: /A sealed time capsule in the journal/ })).toHaveAttribute('src', '/help-screenshots/en/time-capsule-sealed-card.webp');

    await page.goto('/fr/help/stats-and-moods');
    await expect(page.getByRole('heading', { level: 1, name: 'Statistiques et humeurs' })).toBeVisible();
    await page.getByRole('region', { name: 'Articles' }).getByRole('link', { name: 'Noter vos humeurs et les suivre dans le temps' }).click();
    await expectScreenshotsLoaded(page);
    await page.getByRole('region', { name: 'Articles liés' }).getByRole('link', { name: 'Affiner le journal avec les filtres' }).click();
    await expect(page).toHaveURL(/\/fr\/help\/search-and-filters\/filters$/);
    await expect(page.getByRole('img', { name: /La barre de filtres/ })).toHaveAttribute('src', '/help-screenshots/fr/journal-filters.webp');
  });

  test('finds the AI, books and import articles, with their screenshots, in both languages', async ({ page }) => {
    await setupMockApp(page);
    await page.goto('/help?q=ollama');
    await page.getByRole('region', { name: 'Search results' }).getByRole('link', { name: 'Use your own model, and transcribe on your device' }).click();
    await expect(page).toHaveURL(/\/help\/ai\/own-model$/);
    await expectScreenshotsLoaded(page);
    await expect(page.getByRole('img', { name: /The Your own model panel/ })).toHaveAttribute('src', '/help-screenshots/en/local-model-panel.webp');
    await page.getByRole('region', { name: 'Related articles' }).getByRole('link', { name: 'Keep a diary away from AI' }).click();
    await expect(page).toHaveURL(/\/help\/ai\/diary-ai-choice$/);
    await expect(page.getByRole('img', { name: /The Send this to the AI\? dialog/ })).toHaveAttribute('src', '/help-screenshots/en/ai-consent-dialog.webp');

    await page.goto('/fr/help/books-and-memoir');
    await expect(page.getByRole('heading', { level: 1, name: 'Livres et mémoires' })).toBeVisible();
    await page.getByRole('region', { name: 'Articles' }).getByRole('link', { name: 'Garder des versions d’un livre et en partager une' }).click();
    await expectScreenshotsLoaded(page);
    await expect(page.getByRole('img', { name: /L’historique des versions/ })).toHaveAttribute('src', '/help-screenshots/fr/book-versions.webp');

    await page.goto('/fr/help/import-and-export/import-day-one');
    await expectScreenshotsLoaded(page);
    await page.getByRole('region', { name: 'Articles liés' }).getByRole('link', { name: 'Importer des notes Google Keep' }).click();
    await expect(page).toHaveURL(/\/fr\/help\/import-and-export\/import-google-keep$/);
  });

  test('finds the sharing, messages and moderation articles, with their screenshots, in both languages', async ({ page }) => {
    await setupMockApp(page);
    await page.goto('/help?q=selected people');
    await page.getByRole('region', { name: 'Search results' }).getByRole('link', { name: 'Share an entry with selected people' }).click();
    await expect(page).toHaveURL(/\/help\/sharing-and-social\/share-with-selected-people$/);
    await expectScreenshotsLoaded(page);
    await expect(page.getByRole('img', { name: /The Share with selected people dialog/ })).toHaveAttribute('src', '/help-screenshots/en/audience-dialog.webp');
    await page.getByRole('region', { name: 'Related articles' }).getByRole('link', { name: 'Share an entry in a message' }).click();
    await expect(page).toHaveURL(/\/help\/messages\/share-in-a-message$/);
    await expect(page.getByRole('img', { name: /The Discuss with someone dialog/ })).toHaveAttribute('src', '/help-screenshots/en/discuss-with-someone.webp');

    await page.goto('/fr/help/moderation');
    await expect(page.getByRole('heading', { level: 1, name: 'Modération et signalement' })).toBeVisible();
    await page.getByRole('region', { name: 'Articles' }).getByRole('link', { name: 'Signaler une entrée' }).click();
    await expectScreenshotsLoaded(page);
    await expect(page.getByRole('img', { name: /La fenêtre Signaler cette entrée de sam/ })).toHaveAttribute('src', '/help-screenshots/fr/report-dialog.webp');
    await page.getByRole('region', { name: 'Articles liés' }).getByRole('link', { name: 'Quand une décision vous concerne' }).click();
    await expect(page).toHaveURL(/\/fr\/help\/moderation\/moderation-decisions$/);
    await expect(page.getByRole('img', { name: /Une notification : Un administrateur/ })).toHaveAttribute('src', '/help-screenshots/fr/moderation-notice.webp');
  });

  test('finds the privacy, emails and troubleshooting articles, and an error message pasted whole, in both languages', async ({ page }) => {
    await setupMockApp(page);
    await page.goto('/help');
    await page.getByRole('searchbox', { name: 'Search the help center' }).fill('OpenRouter rejected this API key.');
    await page.getByRole('region', { name: 'Search results' }).getByRole('link', { name: 'AI features are missing or do not answer' }).click();
    await expect(page).toHaveURL(/\/help\/troubleshooting\/ai-not-available$/);
    await page.getByRole('region', { name: 'Related articles' }).getByRole('link', { name: 'Your own model does not connect' }).click();
    await expect(page).toHaveURL(/\/help\/troubleshooting\/local-model-problems$/);

    await page.goto('/help?q=two-factor');
    await page.getByRole('region', { name: 'Search results' }).getByRole('link', { name: 'Turn on two-factor sign-in codes' }).click();
    await expectScreenshotsLoaded(page);
    await expect(page.getByRole('img', { name: /The Two-factor authentication setting/ })).toHaveAttribute('src', '/help-screenshots/en/two-factor-setup.webp');
    await page.getByRole('region', { name: 'Related articles' }).getByRole('link', { name: 'See where you are signed in, and sign out other devices' }).click();
    await expect(page.getByRole('img', { name: /The Active sessions table/ })).toHaveAttribute('src', '/help-screenshots/en/active-sessions.webp');

    await page.goto('/fr/help/notifications-and-emails');
    await expect(page.getByRole('heading', { level: 1, name: 'Notifications et e-mails' })).toBeVisible();
    await page.getByRole('region', { name: 'Articles' }).getByRole('link', { name: 'Choisir les e-mails que vous recevez' }).click();
    await expectScreenshotsLoaded(page);
    await expect(page.getByRole('img', { name: /La section Rappel d’écriture par e-mail/ })).toHaveAttribute('src', '/help-screenshots/fr/email-settings.webp');

    await page.goto('/fr/help/troubleshooting');
    await page.getByRole('region', { name: 'Articles' }).getByRole('link', { name: 'Thoughty dit que vous êtes hors ligne, ou injoignable' }).click();
    await expectScreenshotsLoaded(page);
    await expect(page.getByRole('img', { name: /L’avis Vous êtes hors ligne/ })).toHaveAttribute('src', '/help-screenshots/fr/offline-notice.webp');
  });

  test('finds the journal tools, AI readings and profile articles, with their screenshots, in both languages', async ({ page }) => {
    await setupMockApp(page);
    await page.goto('/help?q=quick capture');
    await page.getByRole('region', { name: 'Search results' }).getByRole('link', { name: 'Jot down a quick note from any page' }).click();
    await expect(page).toHaveURL(/\/help\/writing\/quick-capture$/);
    await expectScreenshotsLoaded(page);
    await expect(page.getByRole('img', { name: /The Quick capture box/ })).toHaveAttribute('src', '/help-screenshots/en/quick-capture.webp');

    await page.goto('/help/writing');
    for (const title of ['Start from a template or a prompt card', 'Keep track of your tasks', 'Add a place to an entry', 'Link entries, and reply to your past self', 'Star, pin, archive or listen to an entry', 'Work on many entries at once']) {
      await expect(page.getByRole('region', { name: 'Articles' }).getByRole('link', { name: title })).toBeVisible();
    }
    await page.getByRole('region', { name: 'Articles' }).getByRole('link', { name: 'Keep track of your tasks' }).click();
    await expectScreenshotsLoaded(page);
    await expect(page.getByRole('link', { name: 'Sign in to open this in Thoughty' })).toBeVisible();

    await page.goto('/fr/help?q=doublons');
    await page.getByRole('region', { name: 'Résultats de la recherche' }).getByRole('link', { name: 'Trouver les doublons et ranger vos tags avec l’IA' }).click();
    await expect(page).toHaveURL(/\/fr\/help\/ai\/find-duplicates$/);
    await expect(page.getByRole('img', { name: /La fenêtre Entrées similaires/ })).toHaveAttribute('src', '/help-screenshots/fr/duplicates-dialog.webp');
    await page.goto('/fr/help/privacy-and-account/reading-comfort');
    await expectScreenshotsLoaded(page);
    await page.getByRole('region', { name: 'Articles liés' }).getByRole('link', { name: 'Votre nom, votre photo et votre profil' }).click();
    await expect(page.getByRole('img', { name: /Le haut de la page Profil/ })).toHaveAttribute('src', '/help-screenshots/fr/profile-personal.webp');
  });

  test('a writer goes from the public feed setting to its article', async ({ page }) => {
    await setupMockApp(page, { startAuthenticated: true, config: { theme: 'light' } });
    await page.goto('/profile');
    await page.getByRole('link', { name: 'What leaving the public feed changes' }).click();
    await expect(page).toHaveURL(/\/help\/sharing-and-social\/the-feed$/);
    await expect(page.getByRole('heading', { level: 2, name: 'Stay out of the feed' })).toBeVisible();
  });

  const PHONE_CHECKS = {
    en: { name: 'English', prefix: '', query: 'task', results: 'Search results', light: 'Use the light theme' },
    fr: { name: 'French', prefix: '/fr', query: 'tache', results: 'Résultats de la recherche', light: 'Utiliser le thème clair' },
    es: { name: 'Spanish', prefix: '/es', query: 'tarea', results: 'Resultados de la búsqueda', light: 'Usar el tema claro' },
  } as const;
  for (const { name, prefix, query, results, light } of Object.values(PHONE_CHECKS)) {
    test(`reads well at phone width in ${name}, in the dark and light themes`, async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 780 });
      await setupMockApp(page);
      await page.goto(`${prefix}/help?q=${query}`);
      await expect(page.getByRole('region', { name: results })).toBeVisible();
      await expectAccessible(page);

      await page.goto(`${prefix}/help/writing/composer`);
      await expectScreenshotsLoaded(page);
      await expectAccessible(page);

      await page.getByRole('button', { name: light }).click();
      await expect(page.locator('body')).toHaveClass(/light-mode/);
      await expectAccessible(page);
      await page.goto(`${prefix}/help/diaries-and-tags`);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expectAccessible(page);
    });
  }

  test('reads well with high contrast, light and dark, and from the keyboard', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const { state } = await setupMockApp(page, { startAuthenticated: true, config: { theme: 'light', highContrast: true } });
    await page.goto('/help/getting-started/first-entry');
    await expect(page.locator('body')).toHaveClass(/high-contrast-mode/);
    await expectScreenshotsLoaded(page);
    await expectAccessible(page);

    state.config.theme = 'dark';
    await page.goto('/help');
    await expect(page.locator('body')).not.toHaveClass(/light-mode/);
    await expectAccessible(page);

    // From the search to an article with the keyboard alone
    await page.getByRole('searchbox').focus();
    await page.keyboard.type('focus mode');
    await page.keyboard.press('Tab');
    await expect(page.getByRole('region', { name: 'Search results' }).getByRole('link').first()).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { level: 1, name: 'Write in focus mode' })).toBeVisible();
  });
});
