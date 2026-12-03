import type { Page } from '@playwright/test';

import type { MockEntry, SetupMockAppOptions } from '../support/mockApp.shared';
import { expect } from '../support/test';
import { saveHelpScreenshot } from './capture';
import { demoDiaryName, type DemoLanguage } from './demoJournal';
import { openSocial, socialOptions, WRITERS } from './demoSocial';
import { describeShots, entryCard, label, type Shot } from './shots';

/**
 * The help centre's screenshots for shared diaries (`npm run help:screenshots`), over the social demo: Robin shares
 * the Garden diary with Maya, who accepted and wrote in it, and has invited Sam, who has not answered yet. Its stats count
 * it whole, with each writer's share.
 */

const GARDEN = 3;
const MAYAS_ENTRY = 301;
const ROBINS_RADISHES = 4;

const WORDS = {
  en: { title: 'Tomatoes in', content: 'Planted the six tomato seedlings along the fence, and the basil between them. Robin, the stakes are in the shed.', tag: 'garden' },
  fr: { title: 'Tomates plantées', content: 'J’ai planté les six plants de tomates le long de la clôture, et le basilic entre eux. Robin, les tuteurs sont dans la remise.', tag: 'jardin' },
  es: { title: 'Tomates plantados', content: 'Planté las seis tomateras a lo largo de la valla, y la albahaca entre ellas. Robin, los tutores están en el cobertizo.', tag: 'huerto' },
} as const;

const at = '2026-05-01T09:00:00.000Z';

/** The social demo with the Garden diary shared, Maya's entry among Robin's. */
function sharing(language: DemoLanguage): SetupMockAppOptions {
  const mayasEntry: MockEntry = {
    id: MAYAS_ENTRY, userId: WRITERS.maya.id, authorUsername: WRITERS.maya.username, date: '2026-05-11', index: 1,
    title: WORDS[language].title, content: WORDS[language].content, tags: [WORDS[language].tag], visibility: 'private', diaryId: GARDEN,
  };
  const writer = (name: 'maya' | 'sam' | 'lena') => ({ ...WRITERS[name], avatarUrl: null, followedAt: '2026-02-03T09:00:00.000Z' });
  return {
    initialEntries: [...(socialOptions(language).initialEntries ?? []), mayasEntry],
    // Lena follows Robin back too, so one writer is left to invite
    followedUserIds: [WRITERS.maya.id, WRITERS.sam.id, WRITERS.lena.id],
    writers: { followers: [writer('maya'), writer('sam'), writer('lena')] },
    sharedDiaries: {
      members: {
        [GARDEN]: [
          { writer: { id: 1, username: 'robin', avatarUrl: null }, role: 'owner', status: 'active', invitedAt: at, joinedAt: at },
          { writer: { ...WRITERS.maya, avatarUrl: null }, role: 'coWriter', status: 'active', invitedAt: at, joinedAt: at },
          { writer: { ...WRITERS.sam, avatarUrl: null }, role: 'coWriter', status: 'invited', invitedAt: at, joinedAt: null },
        ],
      },
    },
  };
}

const openShared = (page: Page, language: DemoLanguage, path: string) => openSocial(page, language, path, sharing(language));

const SHOTS: Record<string, Shot> = {
  'shared-diary-members': async (page, language) => {
    await openShared(page, language, '/diaries');
    const card = page.locator('.diary-card').filter({ hasText: demoDiaryName(language, GARDEN) });
    await card.getByRole('button', { name: new RegExp(label(language, 'sharedDiaryShare')) }).click();
    const panel = card.locator('.shared-diary-panel');
    await expect(panel.getByText(WRITERS.sam.username)).toBeVisible();
    await expect(panel.getByLabel(label(language, 'sharedDiaryInviteLabel'))).toBeVisible();
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'shared-diary-members', card, { padding: 8 });
  },
  'shared-diary-journal': async (page, language) => {
    await openShared(page, language, `/journal?diary=${GARDEN}`);
    const mayas = entryCard(page, MAYAS_ENTRY);
    const robins = entryCard(page, ROBINS_RADISHES);
    await expect(mayas.getByText(label(language, 'sharedDiaryWrittenBy').replace('{username}', WRITERS.maya.username))).toBeVisible();
    await expect(robins.getByText(label(language, 'sharedDiaryWrittenByYou'))).toBeVisible();
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'shared-diary-journal', [mayas, robins], { padding: 8 });
  },
  'shared-diary-stats': async (page, language) => {
    await openShared(page, language, `/stats?diary=${GARDEN}`);
    const writers = page.locator('.stats-writers-card');
    await expect(writers.getByRole('rowheader', { name: new RegExp(WRITERS.maya.username) })).toBeVisible();
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'shared-diary-stats', writers, { padding: 8 });
  },
};

describeShots(SHOTS);
