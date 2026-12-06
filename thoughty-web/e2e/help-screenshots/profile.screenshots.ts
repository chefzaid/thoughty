import type { Page } from '@playwright/test';

import { expect } from '../support/test';
import { saveHelpScreenshot } from './capture';
import { openDemo, type DemoLanguage } from './demoJournal';
import { describeShots, label, type Shot } from './shots';

/**
 * The help centre's screenshots for the profile's own settings (`npm run help:screenshots`): the picture and the
 * personal information at the top of the page, the reading comfort of the Appearance section, and Time and calendar.
 */

const BIO = {
  en: 'Gardener on weekends, slow walker the rest of the week.',
  fr: 'Jardinier le week-end, promeneur lent le reste de la semaine.',
  es: 'Hortelano los fines de semana, paseante lento el resto de la semana.',
} as const;

const section = (page: Page, language: DemoLanguage, key: 'personalInfo' | 'appearance') =>
  page.locator('.profile-section').filter({ has: page.getByRole('heading', { name: label(language, key), exact: true }) });

const SHOTS: Record<string, Shot> = {
  'profile-personal': async (page, language) => {
    // Quiet mode leaves out the achievements, so the personal information sits right under the picture
    await openDemo(page, language, '/profile', { config: { bio: BIO[language], quietMode: true } });
    const personal = section(page, language, 'personalInfo');
    await expect(personal.getByLabel(label(language, 'bio'))).toHaveValue(BIO[language]);
    await page.mouse.move(0, 0);
    // From the picture down to the last field of the left column, without the Privacy column's length beside it
    const picture = page.locator('.profile-header-card .profile-avatar-container');
    await saveHelpScreenshot(page, language, 'profile-personal', [picture, personal.locator('.setting-row').last()], { padding: 24 });
  },
  'reading-comfort': async (page, language) => {
    await openDemo(page, language, '/profile', { config: { fontFamily: 'legible', lineSpacing: 'relaxed', letterSpacing: 'wide' } });
    const appearance = section(page, language, 'appearance');
    const preview = appearance.locator('.font-preview-card');
    await expect(preview).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'reading-comfort', [appearance.getByText(label(language, 'fontType'), { exact: true }), preview], { padding: 16 });
  },
  'time-and-calendar': async (page, language) => {
    // A writer who chose Tokyo's time and weeks from Sunday; the section shows the zone and week start in use
    await openDemo(page, language, '/profile', { calendar: { timeZone: 'Asia/Tokyo', weekStart: 'sunday' } });
    const calendar = page.locator('#profile-time-calendar');
    await expect(calendar.getByRole('combobox', { name: label(language, 'writersCalendarZoneSearch') })).toHaveValue('Asia/Tokyo');
    await calendar.scrollIntoViewIfNeeded();
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'time-and-calendar', calendar, { padding: 8 });
  },
};

describeShots(SHOTS);
