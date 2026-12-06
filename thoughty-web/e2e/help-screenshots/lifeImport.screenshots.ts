import type { MockLifeOptions } from '../support/mockApp.routes.life';
import { expect } from '../support/test';
import { saveHelpScreenshot } from './capture';
import { openDemo, type DemoLanguage } from './demoJournal';
import { describeShots, type Shot } from './shots';

/**
 * The help centre's screenshots for Life tracking slice 11 (`npm run help:screenshots`): a block copied from a
 * spreadsheet pasted into a monthly grid, with what was refused, and the spreadsheet import's matching and check, on
 * the demo's day (14 May 2026).
 */

const WORDS = {
  en: {
    area: 'Health', mood: 'Mood', weight: 'Weight', file: 'Spreadsheet file', replace: 'Replace values already recorded',
    csv: 'Mood\nYear,Jan,Feb,Mar,Apr,May,Jun,Jul,Aug,Sep,Oct,Nov,Dec\n2023,3,4,4,5,4,3,4,4,3,4,5,4\n2024,4,4,3,4,5,9,4,4,4,5,4,3\n\nWeight,Jan,Feb,Mar,Apr,May,Jun,Jul,Aug,Sep,Oct,Nov,Dec\n2024,72.4,72.1,71.8,71.5,71.6,71.2,70.9,71.0,70.8,70.6,70.9,71.1\n',
  },
  fr: {
    area: 'Santé', mood: 'Humeur', weight: 'Poids', file: 'Fichier du tableur', replace: 'Remplacer les valeurs déjà enregistrées',
    csv: 'Humeur\nAnnée;janv.;févr.;mars;avr.;mai;juin;juil.;août;sept.;oct.;nov.;déc.\n2023;3;4;4;5;4;3;4;4;3;4;5;4\n2024;4;4;3;4;5;9;4;4;4;5;4;3\n\nPoids;janvier;février;mars;avril;mai;juin;juillet;août;septembre;octobre;novembre;décembre\n2024;72,4;72,1;71,8;71,5;71,6;71,2;70,9;71,0;70,8;70,6;70,9;71,1\n',
  },
  es: {
    area: 'Salud', mood: 'Ánimo', weight: 'Peso', file: 'Archivo de la hoja de cálculo', replace: 'Reemplazar los valores ya registrados',
    csv: 'Ánimo\nAño;ene;feb;mar;abr;may;jun;jul;ago;sept;oct;nov;dic\n2023;3;4;4;5;4;3;4;4;3;4;5;4\n2024;4;4;3;4;5;9;4;4;4;5;4;3\n\nPeso;enero;febrero;marzo;abril;mayo;junio;julio;agosto;septiembre;octubre;noviembre;diciembre\n2024;72,4;72,1;71,8;71,5;71,6;71,2;70,9;71,0;70,8;70,6;70,9;71,1\n',
  },
} as const;

const at = '2026-01-05T09:00:00.000Z';

/** Health with a monthly Mood (1 to 5) and Weight, tracked since 2023; Mood holds 2025 up to April 2026. */
function life(language: DemoLanguage): MockLifeOptions {
  const words = WORDS[language];
  const metric = { areaId: 1, subAreaId: null, helpText: null, direction: 'higher' as const, labels: [], archived: false, frequency: 'month' as const };
  const moods = [4, 3, 4, 5, 4, 4, 3, 4, 5, 4, 4, 3, 4, 4, 5, 4];
  return {
    areas: [{ id: 1, name: words.area, icon: '🩺', color: '#2A9D8F', description: null, position: 0, archived: false, createdAt: at, updatedAt: at }],
    metrics: [
      { ...metric, id: 1, name: words.mood, type: 'rating', minValue: 1, maxValue: 5, unit: null, position: 0, startsOn: '2023-01-01' },
      { ...metric, id: 2, name: words.weight, type: 'number', minValue: 0, maxValue: 300, unit: 'kg', position: 1, startsOn: '2023-01-01' },
    ],
    values: moods.map((value, index) => ({ metricId: 1, period: `${2025 + Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, '0')}`, value, text: null, notApplicable: false })),
  };
}

const SHOTS: Record<string, Shot> = {
  'life-tracking-paste': async (page, language) => {
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    await openDemo(page, language, '/life/1', { config: { lifeTracking: true }, life: life(language) });
    const words = WORDS[language];
    const grid = page.getByRole('table', { name: words.mood });
    const block = page.locator('.life-grid-block').filter({ has: grid });
    // Two rows copied from a spreadsheet, one value off the scale, pasted into 2024
    await page.evaluate((text) => navigator.clipboard.writeText(text), '3\t4\t4\t5\t4\t3\r\n4\t4\t3\t4\t9\t4\r\n');
    await grid.getByRole('textbox').first().click();
    await page.keyboard.press('ControlOrMeta+V');
    await expect(block.locator('.life-grid-refusals li')).toHaveCount(1);
    await grid.getByRole('textbox').nth(12).click();
    for (let step = 0; step < 3; step += 1) await page.keyboard.press('Shift+ArrowRight');
    await expect(block.locator('td.life-grid-selected')).toHaveCount(4);
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'life-tracking-paste', [block], { padding: 12 });
  },
  'life-tracking-import': async (page, language) => {
    await openDemo(page, language, '/life/import', { config: { lifeTracking: true }, life: life(language) });
    const words = WORDS[language];
    await page.getByLabel(words.file).setInputFiles({ name: 'history.csv', mimeType: 'text/csv', buffer: Buffer.from(words.csv) });
    const sections = page.locator('.life-section');
    await expect(sections).toHaveCount(4);
    await page.getByRole('checkbox', { name: words.replace }).check();
    await expect(sections.nth(3).locator('.life-grid-refusals li')).toHaveCount(1);
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'life-tracking-import', [sections.nth(2), sections.nth(3)], { padding: 12 });
  },
};

describeShots(SHOTS);
