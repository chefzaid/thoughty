import type { Page } from '@playwright/test';

import { buildZip } from '../../src/test/zipFixture';
import { expect } from '../support/test';
import { saveHelpScreenshot } from './capture';
import { openDemo, type DemoLanguage } from './demoJournal';
import { describeShots, label, type Shot } from './shots';

/**
 * The help centre's screenshots for import and export (`npm run help:screenshots`): the export choices, a file's
 * import preview with the entries already in the journal found again, a Day One export read in the browser, and
 * cloud sync with Google Drive connected and synced each day.
 */

const WORDS = {
  en: {
    imported: [
      { date: '2026-05-13', content: 'Took the long way home along the river. The light on the water made everything feel lighter.', tags: ['walks'] },
      { date: '2026-05-10', content: 'Pulled the first radishes today. Small, crisp and very peppery. The peas are climbing the net at last.', tags: ['garden', 'harvest'] },
      { date: '2025-09-02', content: 'First day back after the holidays. The office smelled of new paint.', tags: ['work'] },
      { date: '2025-09-14', content: 'Apple picking with the neighbours. We came home with two full baskets.', tags: ['autumn', 'friends'] },
      { date: '2025-10-03', content: 'Rain on the roof all night. Slept like a stone.', tags: ['home'] },
      { date: '2025-11-21', content: 'Lit the stove for the first time this year.', tags: ['home', 'winter'] },
    ],
    dayOne: [
      { title: 'Fireworks over the river', date: '2023-07-14T19:30:00Z', tags: ['summer'] },
      { title: 'Landed by the sea', date: '2019-04-02T08:00:00Z', tags: ['trip'] },
    ],
  },
  fr: {
    imported: [
      { date: '2026-05-13', content: 'Je suis rentré par le chemin de la rivière. La lumière sur l’eau rendait tout plus léger.', tags: ['balades'] },
      { date: '2026-05-10', content: 'Premiers radis récoltés aujourd’hui. Petits, croquants et bien piquants. Les petits pois grimpent enfin au filet.', tags: ['jardin', 'récolte'] },
      { date: '2025-09-02', content: 'Premier jour de reprise après les vacances. Le bureau sentait la peinture fraîche.', tags: ['travail'] },
      { date: '2025-09-14', content: 'Cueillette de pommes avec les voisins. Deux paniers pleins au retour.', tags: ['automne', 'amis'] },
      { date: '2025-10-03', content: 'La pluie sur le toit toute la nuit. Dormi comme une pierre.', tags: ['maison'] },
      { date: '2025-11-21', content: 'Allumé le poêle pour la première fois de l’année.', tags: ['maison', 'hiver'] },
    ],
    dayOne: [
      { title: 'Feu d’artifice sur la rivière', date: '2023-07-14T19:30:00Z', tags: ['été'] },
      { title: 'Arrivée au bord de la mer', date: '2019-04-02T08:00:00Z', tags: ['voyage'] },
    ],
  },
  es: {
    imported: [
      { date: '2026-05-13', content: 'Volví a casa por el camino largo, junto al río. La luz sobre el agua lo hacía todo más ligero.', tags: ['paseos'] },
      { date: '2026-05-10', content: 'Hoy arranqué los primeros rábanos. Pequeños, crujientes y muy picantes. Los guisantes por fin trepan por la red.', tags: ['huerto', 'cosecha'] },
      { date: '2025-09-02', content: 'Primer día de vuelta después de las vacaciones. La oficina olía a pintura nueva.', tags: ['trabajo'] },
      { date: '2025-09-14', content: 'Recogida de manzanas con los vecinos. Volvimos con dos cestas llenas.', tags: ['otoño', 'amigos'] },
      { date: '2025-10-03', content: 'Lluvia sobre el tejado toda la noche. Dormí como un tronco.', tags: ['casa'] },
      { date: '2025-11-21', content: 'Encendí la estufa por primera vez este año.', tags: ['casa', 'invierno'] },
    ],
    dayOne: [
      { title: 'Fuegos artificiales sobre el río', date: '2023-07-14T19:30:00Z', tags: ['verano'] },
      { title: 'Llegada junto al mar', date: '2019-04-02T08:00:00Z', tags: ['viaje'] },
    ],
  },
} as const;

/** The file names of the shots' imports, in each language. */
const FILE_NAMES: Record<DemoLanguage, { readonly travel: string; readonly journal: string }> = {
  en: { travel: 'Travel.json', journal: 'old-journal.json' },
  fr: { travel: 'Voyages.json', journal: 'ancien-journal.json' },
  es: { travel: 'Viajes.json', journal: 'diario-antiguo.json' },
};

const ioSection = (page: Page, id: string) => page.locator(`#${id}`);

/** A Day One export of two journals, one photo in the first: what the app shows before importing it. */
async function dayOneExport(language: DemoLanguage): Promise<Buffer> {
  const [first, second] = WORDS[language].dayOne;
  const journal = (entries: object[]) => JSON.stringify({ metadata: { version: '1.0' }, entries });
  return Buffer.from(await buildZip([
    {
      name: 'Journal.json',
      data: journal([{
        uuid: 'D1', creationDate: first.date, timeZone: 'Europe/Paris', text: `# ${first.title}\n\n![](dayone-moment://P1)`,
        tags: [...first.tags], starred: true, photos: [{ identifier: 'P1', md5: 'aa11', type: 'jpeg' }],
      }]),
    },
    {
      name: FILE_NAMES[language].travel,
      data: journal([{ uuid: 'D2', creationDate: second.date, timeZone: 'Europe/Paris', text: `# ${second.title}`, tags: [...second.tags] }]),
    },
    { name: 'photos/aa11.jpeg', data: new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]), store: true },
  ]));
}

const SHOTS: Record<string, Shot> = {
  'export-section': async (page, language) => {
    await openDemo(page, language, '/import-export?diary=1&section=export');
    const section = ioSection(page, 'export-section');
    await section.getByLabel(label(language, 'exportFormat')).selectOption('json');
    await expect(section.getByText(label(language, 'includeLocationShort'))).toBeVisible();
    // The section beside Import is as tall as it: its title down to its button
    await saveHelpScreenshot(page, language, 'export-section', [section.getByRole('heading', { name: label(language, 'export'), exact: true }), section.getByRole('button', { name: label(language, 'downloadExport') })], { padding: 24 });
  },
  'import-preview': async (page, language) => {
    const { state } = await openDemo(page, language, '/import-export?diary=1&section=import');
    // The preview finds the entries already in the journal again, by their day and text, as the API does
    await page.route('**/api/io/preview', async (route) => {
      const { entries } = JSON.parse((route.request().postDataJSON() as { content: string }).content) as { entries: Array<{ date: string; content: string }> };
      const known = (entry: { date: string; content: string }) => state.entries.some((own) => own.date === entry.date && own.content === entry.content);
      const duplicates = entries.filter(known);
      await route.fulfill({ json: { entries, totalCount: entries.length, duplicates, duplicateCount: duplicates.length } });
    });
    const section = ioSection(page, 'import-section');
    const entries = WORDS[language].imported.map((entry) => ({ ...entry, index: 1, format: 'plain' }));
    await page.locator('#file-input').setInputFiles({
      name: FILE_NAMES[language].journal,
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify({ entries })),
    });
    const preview = section.locator('.preview-box').first();
    await expect(preview.getByText(label(language, 'skipDuplicates'))).toBeVisible();
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'import-preview', [section.getByRole('heading', { name: label(language, 'import'), exact: true }), preview], { padding: 16 });
  },
  'app-import-preview': async (page, language) => {
    await openDemo(page, language, '/import-export?diary=1&section=import');
    const panel = page.getByRole('region', { name: label(language, 'appImportTitle') });
    await panel.getByLabel(label(language, 'appImportChoose')).setInputFiles({ name: 'Day One export.zip', mimeType: 'application/zip', buffer: await dayOneExport(language) });
    await expect(panel.getByRole('button', { name: label(language, 'appImportStart') })).toBeVisible();
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'app-import-preview', panel, { padding: 12 });
  },
  'cloud-sync': async (page, language) => {
    await openDemo(page, language, '/import-export?diary=1&section=import', {
      cloudStatus: {
        google_drive: { connected: true, connectedAt: '2026-03-02T09:00:00.000Z' },
        onedrive: { connected: false },
        dropbox: { connected: false },
      },
      cloudSchedules: {
        google_drive: {
          enabled: true, frequency: 'daily', format: 'json', includeVisibility: true,
          lastSyncAt: '2026-05-14T04:00:00.000Z', nextSyncAt: '2026-05-15T04:00:00.000Z',
        },
      },
    });
    const card = page.locator('.cloud-sync-card').filter({ hasText: 'Google Drive' });
    await expect(card.getByRole('button', { name: label(language, 'cloudSyncNow') })).toBeVisible();
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'cloud-sync', card, { padding: 12 });
  },
};

describeShots(SHOTS);
