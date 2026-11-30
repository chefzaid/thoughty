import { defineConfig } from '@playwright/test';

import base from './playwright.config';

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
});
