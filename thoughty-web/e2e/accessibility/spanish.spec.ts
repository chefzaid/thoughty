import AxeBuilder from '../support/axe';
import { expect, test, type Locator, type Page } from '../support/test';
import { setupMockApp } from '../support/mockApp';

type RouteContent = (page: Page) => Locator[];

/** The main signed-in pages of a writer who uses Thoughty in Spanish, each by what it shows once loaded. */
const SPANISH_ROUTES: Record<string, RouteContent> = {
  '/welcome': (page) => [page.getByRole('list', { name: '¿Qué te trae por aquí?' }), page.getByRole('button', { name: 'Omitir y abrir mi diario' })],
  '/journal': (page) => [
    page.getByRole('button', { name: 'Gestionar diarios' }),
    page.getByRole('textbox', { name: 'Fecha de la entrada' }),
    page.getByPlaceholder('¿Qué tienes en mente?'),
  ],
  '/feed': (page) => [page.getByText('Todavía no hay entradas públicas de la comunidad.')],
  '/messages': (page) => [page.getByText('Todavía no hay conversaciones.')],
  '/people': (page) => [page.getByRole('heading', { level: 1, name: 'Personas' })],
  '/tasks': (page) => [page.getByRole('heading', { level: 1, name: 'Tareas pendientes' })],
  '/memoir': (page) => [page.getByRole('form', { name: 'Empieza tus memorias' })],
  '/memoir/simple': (page) => [page.getByText('Tus memorias todavía no han empezado. Empiézalas desde la aplicación completa.')],
  '/tags': (page) => [page.getByRole('heading', { name: 'Organización de etiquetas' })],
  '/profile': (page) => [
    page.getByRole('combobox', { name: 'Género' }),
    page.getByRole('switch', { name: 'Enviarme «Un día como hoy» por correo' }),
    page.getByText('0 de 100 etapas'),
    page.getByText('No tienes tokens de acceso.'),
  ],
  '/diaries': (page) => [page.getByRole('textbox', { name: 'Nombre del diario' }), page.getByText('Diario predeterminado')],
  '/stats': (page) => [
    page.getByText('Este diario todavía no tiene un objetivo de escritura.'),
    page.getByText('Todavía no hay actividad en el diario.'),
  ],
  '/review': (page) => [page.getByText('Escribe tu primera entrada para empezar el resumen de tu año.')],
  '/import-export': (page) => [
    page.getByRole('region', { name: 'Desde otra aplicación' }),
    page.getByRole('textbox', { name: 'Dedicatoria' }),
  ],
  '/recycle-bin': (page) => [page.getByText('La papelera está vacía. Las entradas que eliminas esperan aquí 30 días.')],
};

async function expectNoAccessibilityViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(results.violations.map(({ id, impact, nodes }) => ({ id, impact, targets: nodes.map((node) => node.target) }))).toEqual([]);
}

test.describe('The signed-in app in Spanish', () => {
  test.setTimeout(60_000);

  for (const theme of ['dark', 'light'] as const) {
    for (const [path, content] of Object.entries(SPANISH_ROUTES)) {
      test(`${theme} ${path} reads in Spanish with no accessibility violations`, async ({ page }) => {
        await setupMockApp(page, { startAuthenticated: true, config: { theme, language: 'es' } });
        await page.goto(path);
        for (const part of content(page)) await expect(part).toBeVisible();
        await expect(page.locator('html')).toHaveAttribute('lang', 'es');

        await expectNoAccessibilityViolations(page);
      });
    }
  }

  test('writes dates, counts and plurals the Spanish way', async ({ page }) => {
    await setupMockApp(page, {
      startAuthenticated: true,
      config: { language: 'es' },
      initialTrash: [
        { id: 41, date: '2026-10-20', index: 1, content: 'Lluvia en la ventana del tranvía.', tags: [], visibility: 'private', diaryId: 1, deletedAt: new Date().toISOString() },
        { id: 42, date: '2026-10-18', index: 1, content: 'Pan de la panadería de la esquina.', tags: [], visibility: 'private', diaryId: 1, deletedAt: new Date().toISOString() },
      ],
    });
    await page.goto('/recycle-bin');
    await expect(page.getByRole('article')).toHaveCount(2);
    await expect(page.getByText('2 entradas en la papelera')).toBeVisible();

    await page.getByRole('button', { name: 'Eliminar para siempre la entrada del 20 de octubre de 2026' }).click();
    const dialog = page.getByRole('alertdialog', { name: '¿Eliminar para siempre?' });
    await expect(dialog).toContainText('La entrada del 20 de octubre de 2026 se eliminará con su historial y sus archivos.');
    await expectNoAccessibilityViolations(page);
  });
});
