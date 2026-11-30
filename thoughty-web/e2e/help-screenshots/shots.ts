import type { Page } from '@playwright/test';

import { translations } from '../../src/utils/translations';
import { test } from '../support/test';
import type { DemoLanguage } from './demoJournal';

/**
 * What every screenshot file shares: a shot takes the page and a language and saves its images
 * (`saveHelpScreenshot`); `describeShots` runs each one in English and French, light theme, at the
 * config's 2x, in a 1024 by 800 window unless the shot sets its own.
 */
export type Shot = (page: Page, language: DemoLanguage) => Promise<void>;

export const label = (language: DemoLanguage, key: keyof typeof translations.en) => translations[language][key];
export const composer = (page: Page) => page.locator('form').first();
export const entryCard = (page: Page, id: number) => page.locator(`#entry-${id}`);

export function describeShots(shots: Record<string, Shot>): void {
  for (const language of ['en', 'fr'] as const) {
    test.describe(`help screenshots in ${language === 'en' ? 'English' : 'French'}`, () => {
      test.use({ locale: language === 'en' ? 'en-US' : 'fr-FR', viewport: { width: 1024, height: 800 } });
      for (const [id, shot] of Object.entries(shots)) {
        test(id, async ({ page }) => {
          await shot(page, language);
        });
      }
    });
  }
}
