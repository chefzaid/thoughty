import type { Page } from '@playwright/test';

import type { SetupMockAppOptions } from '../support/mockApp.shared';
import { expect } from '../support/test';
import { saveHelpScreenshot } from './capture';
import { demoOptions, openDemo, type DemoLanguage } from './demoJournal';
import { describeShots, entryCard, label, type Shot } from './shots';

/**
 * The help centre's screenshots for an entry in several diaries (`npm run help:screenshots`), over the demo journal:
 * the coast trip (entry 3) is written in Travel; Garden is shared with a co-writer, so ticking it says who will see the
 * entry; deleting Travel, where the trip is also shown in Personal, asks what becomes of it and of the entries only there.
 */

const TRIP = 3;
const TRAVEL = 2;
const GARDEN = 3;
const at = '2026-05-01T09:00:00.000Z';

/** The demo journal with Garden shared with Maya, and the trip shown in Personal when asked, with the tickets only in Travel. */
function options(language: DemoLanguage, tripAlsoIn: number[] = []): SetupMockAppOptions {
  const demo = demoOptions(language);
  const entries = (demo.initialEntries ?? []).map((entry) => (entry.id === TRIP ? { ...entry, alsoIn: tripAlsoIn } : entry));
  const trip = entries.find((entry) => entry.id === TRIP);
  const tickets = trip && tripAlsoIn.length > 0
    ? [{ ...trip, id: 90, index: trip.index + 1, alsoIn: [], tags: [], content: language === 'en' ? 'Train tickets booked.' : 'Billets de train réservés.' }]
    : [];
  return {
    initialEntries: [...entries, ...tickets],
    sharedDiaries: {
      members: {
        [GARDEN]: [
          { writer: { id: 1, username: 'robin', avatarUrl: null }, role: 'owner', status: 'active', invitedAt: at, joinedAt: at },
          { writer: { id: 2, username: 'maya', avatarUrl: null }, role: 'coWriter', status: 'active', invitedAt: at, joinedAt: at },
        ],
      },
    },
  };
}

const diaryName = (language: DemoLanguage, id: number) => (language === 'en' ? ['Personal', 'Travel', 'Garden'] : ['Personnel', 'Voyages', 'Jardin'])[id - 1]!;

async function openAlsoIn(page: Page, language: DemoLanguage) {
  await openDemo(page, language, `/journal?diary=${TRAVEL}`, options(language));
  await entryCard(page, TRIP).getByRole('button', { name: label(language, 'moreActions') }).click();
  await page.getByRole('menuitem', { name: label(language, 'alsoInAction') }).click();
  return page.getByRole('dialog', { name: label(language, 'alsoInTitle') });
}

const SHOTS: Record<string, Shot> = {
  'also-in-dialog': async (page, language) => {
    const dialog = await openAlsoIn(page, language);
    await dialog.getByRole('checkbox', { name: new RegExp(diaryName(language, GARDEN)) }).check();
    await expect(dialog.getByRole('status')).toBeVisible();
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'also-in-dialog', dialog, { padding: 16 });
  },
  'also-in-delete-diary': async (page, language) => {
    await openDemo(page, language, '/diaries', options(language, [1]));
    const card = page.locator('.diary-card').filter({ hasText: diaryName(language, TRAVEL) });
    await card.getByTitle(label(language, 'delete')).click();
    const dialog = page.getByRole('alertdialog', { name: label(language, 'deleteDiary') });
    await expect(dialog.getByRole('group')).toHaveCount(2);
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'also-in-delete-diary', dialog, { padding: 16 });
  },
};

describeShots(SHOTS);
