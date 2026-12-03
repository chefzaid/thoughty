import { expect, test, type Page } from '../support/test';
import { setupMockApp } from '../support/mockApp';
import { goToView, navGroupButton } from '../support/navigation';

const SPANISH_TITLE = 'Un diario privado que se convierte en la historia de tu vida.';

const preferences = (page: Page) => page.getByRole('group', { name: /^(Language and theme|Langue et thème|Idioma y tema)$/ });

async function headLinks(page: Page) {
  return page.evaluate(() => [...document.head.querySelectorAll<HTMLLinkElement>('link[rel="canonical"], link[rel="alternate"]')]
    .map((link) => `${link.rel} ${link.hreflang || '-'} ${new URL(link.href).pathname}`));
}

test.describe('Switching the interface language to Spanish', () => {
  test('a writer switches the app to Spanish in the profile, keeps it after a reload, and switches back', async ({ page }) => {
    const { state } = await setupMockApp(page, { startAuthenticated: true, config: { language: 'en' } });
    await page.goto('/profile');

    await page.getByRole('button', { name: 'Español' }).click();
    await page.getByRole('button', { name: 'Save Changes' }).click();
    await expect.poll(() => state.config.language).toBe('es');
    await expect(page.getByRole('button', { name: 'Guardar los cambios' })).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'es');
    await expect(page.getByRole('button', { name: 'Español' })).toHaveClass(/\bactive\b/);

    // The whole app follows: the navigation, the journal, and the saved language after a reload
    await expect(navGroupButton(page, 'Escritura')).toBeVisible();
    await goToView(page, 'Diario', 'es');
    await expect(page.getByPlaceholder('¿Qué tienes en mente?')).toBeVisible();
    await page.reload();
    await expect(page.getByPlaceholder('¿Qué tienes en mente?')).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'es');

    // The help centre's link opens it in Spanish
    await expect(page.getByRole('link', { name: 'Ayuda', exact: true })).toHaveAttribute('href', '/es/help');

    await page.goto('/profile');
    await page.getByRole('button', { name: 'English' }).click();
    await page.getByRole('button', { name: 'Guardar los cambios' }).click();
    await expect.poll(() => state.config.language).toBe('en');
    await expect(page.getByRole('button', { name: 'Save Changes' })).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  });

  test('a visitor picks Spanish on a public page, which opens its Spanish address, and English again', async ({ page }) => {
    await setupMockApp(page);
    await page.goto('/privacy');
    await expect(page.getByRole('heading', { level: 1, name: 'Privacy Policy' })).toBeVisible();

    await preferences(page).getByRole('button', { name: 'Español' }).click();
    await expect(page).toHaveURL(/\/es\/privacy$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Política de privacidad' })).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'es');
    expect(await headLinks(page)).toEqual([
      'canonical - /es/privacy',
      'alternate en /privacy',
      'alternate fr /fr/privacy',
      'alternate es /es/privacy',
      'alternate x-default /privacy',
    ]);

    // The sign-in page after it reads in Spanish too
    await page.goto('/login');
    await expect(page.getByText('Hola de nuevo')).toBeVisible();

    await page.goto('/es/privacy');
    await preferences(page).getByRole('button', { name: 'English' }).click();
    await expect(page).toHaveURL(/\/privacy$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Privacy Policy' })).toBeVisible();
  });

  test.describe('in a Spanish browser', () => {
    test.use({ locale: 'es-MX' });

    test('the presentation page opens in Spanish, and a sign-up starts the account in Spanish', async ({ page }) => {
      const { state } = await setupMockApp(page, { signUp: { instant: true } });
      await page.goto('/');
      await expect(page).toHaveURL(/\/es\/$/);
      await expect(page.getByRole('heading', { level: 1, name: SPANISH_TITLE })).toBeVisible();
      await expect(preferences(page).getByRole('button', { name: 'Español' })).toHaveAttribute('aria-pressed', 'true');

      await page.getByRole('button', { name: 'Registrarse' }).first().click();
      await expect(page.getByText('Crea tu cuenta')).toBeVisible();
      await page.locator('#username').fill('Lucia');
      await page.locator('#email').fill('lucia@example.com');
      await page.locator('#password').fill('Escribir123!');
      await page.locator('#confirmPassword').fill('Escribir123!');
      await page.getByRole('button', { name: 'Registrarse', exact: true }).click();

      await expect(page.getByRole('heading', { level: 1, name: 'Te damos la bienvenida a Thoughty' })).toBeVisible();
      expect(state.signUp.lastRegisterPayload).toMatchObject({ language: 'es' });
      expect(state.config).toMatchObject({ language: 'es' });
    });

    test('the help centre opens in Spanish, and offers English, French and Spanish', async ({ page }) => {
      await setupMockApp(page);
      await page.goto('/help/writing/dictation');
      await expect(page).toHaveURL(/\/es\/help\/writing\/dictation$/);
      await expect(page.getByRole('heading', { level: 1, name: 'Dictar en lugar de escribir' })).toBeVisible();
      const languages = preferences(page).getByRole('group', { name: 'Idioma' });
      await expect(languages.getByRole('button')).toHaveText(['EN', 'FR', 'ES']);

      await languages.getByRole('button', { name: 'English' }).click();
      await expect(page).toHaveURL(/\/help\/writing\/dictation$/);
      await expect(page.getByRole('heading', { level: 1, name: 'Dictate instead of typing' })).toBeVisible();
    });
  });
});
