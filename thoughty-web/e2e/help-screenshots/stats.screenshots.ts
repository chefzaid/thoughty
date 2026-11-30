import type { Page } from '@playwright/test';

import { expect } from '../support/test';
import { saveHelpScreenshot } from './capture';
import { openDemo, type DemoLanguage } from './demoJournal';
import { describeShots, label, type Shot } from './shots';

/**
 * The help centre's screenshots for stats and moods (`npm run help:screenshots`), from the demo writer's year
 * and a half of entries (`demoHistory.ts`): the summary and activity map, the writing goal of the first diary,
 * the recorded moods, the personal records and the year in review.
 */

async function openStats(page: Page, language: DemoLanguage, path = '/stats') {
  await page.setViewportSize({ width: 1024, height: 1000 });
  await openDemo(page, language, path, {}, { history: true });
  await expect(page.locator('.heatmap-card')).toBeVisible();
  await page.mouse.move(0, 0);
}

const SHOTS: Record<string, Shot> = {
  'stats-overview': async (page, language) => {
    await openStats(page, language);
    await saveHelpScreenshot(page, language, 'stats-overview', [page.locator('.stats-summary'), page.locator('.heatmap-card')], { padding: 12 });
  },
  'stats-writing-goal': async (page, language) => {
    await openStats(page, language, '/stats?diary=1');
    const goal = page.locator('.goal-card');
    await expect(goal.getByText(label(language, 'diaryGoal'))).toBeVisible();
    await saveHelpScreenshot(page, language, 'stats-writing-goal', goal, { padding: 12 });
  },
  'stats-moods': async (page, language) => {
    await openStats(page, language);
    const moods = page.getByRole('region', { name: label(language, 'statsMoodTitle') });
    await moods.scrollIntoViewIfNeeded();
    await expect(moods.getByText(label(language, 'statsMoodOverTime'))).toBeVisible();
    await saveHelpScreenshot(page, language, 'stats-moods', moods, { padding: 12 });
  },
  'stats-records': async (page, language) => {
    await openStats(page, language);
    const records = page.locator('.records-card');
    await records.scrollIntoViewIfNeeded();
    await saveHelpScreenshot(page, language, 'stats-records', records, { padding: 12 });
  },
  'year-in-review': async (page, language) => {
    await page.setViewportSize({ width: 1024, height: 1000 });
    await openDemo(page, language, '/review?year=2025', {}, { history: true });
    const hero = page.locator('.review-hero');
    await expect(hero).toBeVisible();
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'year-in-review', [page.locator('.page-header'), hero], { padding: 16 });
  },
};

describeShots(SHOTS);
