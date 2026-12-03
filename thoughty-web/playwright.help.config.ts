import { defineConfig } from '@playwright/test';

import { SHOT_LANGUAGES, shotGroupTitle, type ShotLanguage } from './e2e/help-screenshots/languages';
import base, { devServer } from './playwright.config';

/**
 * The help centre's screenshots (`npm run help:screenshots`), apart from the e2e suite: its files end in
 * `.screenshots.ts`, which the default run's test match leaves out, so CI never takes them. Each one drives
 * the app against the mock API with the demo journal and writes WebP images to `public/help-screenshots/`.
 * One worker, in order, so two runs write the same images (docs/development.md › Help centre screenshots).
 */
export default defineConfig({
  ...base,
  testDir: './e2e/help-screenshots',
  testMatch: '**/*.screenshots.ts',
  fullyParallel: false,
  workers: 1,
  // On the dev server, as the published images were taken: the e2e build's stylesheets load in another order,
  // which moves a few form controls by a pixel (the composer's attachments, Manage Diaries)
  webServer: devServer,
  retries: 0,
  reporter: 'list',
  // Its own folder, so a run never clears the traces of an e2e run in test-results/
  outputDir: './test-results/help-screenshots',
  use: {
    ...base.use,
    locale: 'en-US',
    timezoneId: 'Europe/Paris',
    colorScheme: 'light',
    deviceScaleFactor: 2,
    trace: 'off',
    screenshot: 'off',
  },
  // One project per language, each running only its own describe group: the browser itself starts in that
  // language, since date and time fields draw their empty parts (mm/dd/yyyy, AM/PM) from the browser's language,
  // not from the page's locale, and a browser's language is set once, when it starts
  projects: (Object.keys(SHOT_LANGUAGES) as ShotLanguage[]).map((language) => {
    const { locale, posix } = SHOT_LANGUAGES[language];
    return {
      name: language,
      grep: new RegExp(shotGroupTitle(language)),
      use: {
        locale,
        launchOptions: { args: [`--lang=${locale}`], env: { ...process.env, LANG: `${posix}.UTF-8`, LANGUAGE: posix } },
      },
    };
  }),
});
