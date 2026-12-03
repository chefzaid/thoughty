import type { Page } from '@playwright/test';

import { seedReaderLists } from '../support/mockApp.routes.audiences';
import { seedSharedAiChat } from '../support/mockApp.routes.shared-ai-chats';
import { mockShareLinks } from '../support/mockApp.routes.share-links';
import type { SetupMockAppOptions } from '../support/mockApp.shared';
import { expect } from '../support/test';
import { saveHelpScreenshot } from './capture';
import type { DemoLanguage } from './demoJournal';
import { freshEntry, listName, MAYA_MARKET, openSocial, ROBINS_PUBLIC_ENTRY, WRITERS } from './demoSocial';
import { atDemoTime, describeShots, entryCard, label, type Shot } from './shots';

/**
 * The help centre's screenshots for sharing, the feed and social (`npm run help:screenshots`), over the social demo
 * (`demoSocial.ts`): the feed and its tabs, the banner a live push brings (the realtime mock), the Following tab, a
 * teaser of a writer who approves followers, comments and their controls, the writer menu, choosing selected
 * people, a private link, an image card, the AI chat a writer shared under an entry and the leaderboard.
 */

/** The AI chat Maya shared under her market entry, as a model could have answered her, in each language. */
const SHARED_CHAT = {
  en: {
    messages: [
      { role: 'user' as const, content: 'Why do small things like the cherry seller make my whole morning?' },
      { role: 'assistant' as const, content: 'They are a sign that the week has a rhythm you can count on. Seeing the seller back at the corner, and sharing what you bought, turns an errand into a small ritual. What other rituals like this one do you have?' },
    ],
    comment: 'The bakery on my street does this for me.',
  },
  fr: {
    messages: [
      { role: 'user' as const, content: 'Pourquoi de petites choses comme la marchande de cerises font-elles toute ma matinée ?' },
      { role: 'assistant' as const, content: 'Elles montrent que la semaine a un rythme sur lequel vous pouvez compter. Retrouver la marchande au coin de la rue, et partager ce que vous avez acheté, change une course en petit rituel. Quels autres rituels de ce genre avez-vous ?' },
    ],
    comment: 'La boulangerie de ma rue me fait le même effet.',
  },
  es: {
    messages: [
      { role: 'user' as const, content: '¿Por qué cosas pequeñas como el vendedor de cerezas me alegran toda la mañana?' },
      { role: 'assistant' as const, content: 'Son una señal de que la semana tiene un ritmo con el que puedes contar. Volver a ver al vendedor en la esquina, y compartir lo que compraste, convierte un recado en un pequeño ritual. ¿Qué otros rituales como este tienes?' },
    ],
    comment: 'La panadería de mi calle me hace el mismo efecto.',
  },
} as const;

const feedTab = (page: Page, language: DemoLanguage, key: Parameters<typeof label>[1]) =>
  page.locator('.feed-scope').getByRole('button', { name: label(language, key), exact: true });

async function openFeed(page: Page, language: DemoLanguage, extra: SetupMockAppOptions = {}) {
  const mock = await openSocial(page, language, '/feed', extra);
  await expect(page.locator('.feed-entry').first()).toBeVisible();
  return mock;
}

/** Opens the menu of an entry of Robin's journal (`demoJournal.ts` entry 2, public in the social demo). */
async function openEntryMenu(page: Page, language: DemoLanguage) {
  await openSocial(page, language, '/journal?diary=1');
  const card = entryCard(page, ROBINS_PUBLIC_ENTRY);
  await expect(card).toBeVisible();
  await card.getByRole('button', { name: label(language, 'moreActions') }).click();
  return card;
}

const SHOTS: Record<string, Shot> = {
  'feed-community': async (page, language) => {
    await openFeed(page, language);
    const second = page.locator('.feed-entry').nth(1);
    await expect(second.getByText(label(language, 'feedSharedWithYou'))).toBeVisible();
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'feed-community', [page.locator('.feed-page .page-header'), second], { padding: 16 });
  },
  'feed-new-entries': async (page, language) => {
    const { state, realtime } = await openFeed(page, language);
    await expect.poll(() => realtime.openCount).toBe(1);
    // Maya publishes while the feed is open: the push names nothing, and the feed offers it without moving
    state.entries.push(freshEntry(language));
    realtime.push({ type: 'feed' });
    const banner = page.locator('.feed-new-entries');
    await expect(banner).toBeVisible();
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'feed-new-entries', [banner, page.locator('.feed-entry').first()], { padding: 16 });
  },
  'feed-following': async (page, language) => {
    // Robin approves followers, and Ines asks to follow
    await openFeed(page, language, {
      followerCount: 2,
      followApproval: { approvingAuthorIds: [WRITERS.lena.id], required: true, requests: [{ ...WRITERS.ines, avatarUrl: null, followedAt: '2026-05-14T06:00:00.000Z' }] },
    });
    await feedTab(page, language, 'feedFollowing').click();
    const panel = page.locator('.feed-following');
    await expect(panel.getByText(WRITERS.sam.username).first()).toBeVisible();
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'feed-following', panel, { padding: 12 });
  },
  'feed-teaser': async (page, language) => {
    await openFeed(page, language);
    const teaser = page.locator('.feed-teaser');
    await expect(teaser.getByRole('button', { name: label(language, 'askToFollowAuthor') })).toBeVisible();
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'feed-teaser', teaser, { padding: 12 });
  },
  'feed-comments': async (page, language) => {
    await openFeed(page, language);
    const entry = page.locator('.feed-entry').first();
    await entry.locator('.feed-comments-toggle').click();
    await expect(entry.locator('.feed-comment-form')).toBeVisible();
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'feed-comments', entry, { padding: 12 });
  },
  'comment-controls': async (page, language) => {
    await openFeed(page, language);
    await feedTab(page, language, 'feedMine').click();
    const entry = page.locator('.feed-entry').first();
    await entry.locator('.feed-comments-toggle').click();
    await expect(entry.getByText(label(language, 'commentPinned'))).toBeVisible();
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'comment-controls', entry.locator('.feed-entry-comments'), { padding: 12 });
  },
  'writer-menu': async (page, language) => {
    await openFeed(page, language);
    const entry = page.locator('.feed-entry').first();
    await entry.locator('.feed-writer-menu-button').click();
    const menu = entry.getByRole('menu');
    await expect(menu).toBeVisible();
    await saveHelpScreenshot(page, language, 'writer-menu', [entry.locator('.feed-author, header').first(), menu], { padding: 12 });
  },
  'audience-dialog': async (page, language) => {
    const { state } = await openSocial(page, language, '/journal?diary=1');
    seedReaderLists(state, [{
      id: 7, name: listName(language), entryCount: 0, createdAt: '2026-04-02T09:00:00.000Z',
      members: [{ id: WRITERS.maya.id, username: WRITERS.maya.username, avatarUrl: null }, { id: WRITERS.sam.id, username: WRITERS.sam.username, avatarUrl: null }],
    }]);
    const card = entryCard(page, 1);
    await expect(card).toBeVisible();
    await card.getByRole('button', { name: label(language, 'moreActions') }).click();
    await page.getByRole('menuitem', { name: label(language, 'shareWithSelected') }).click();
    const dialog = page.getByRole('dialog', { name: label(language, 'audienceDialogTitle') });
    await expect(dialog.getByText(listName(language))).toBeVisible();
    await dialog.getByRole('checkbox', { name: new RegExp(listName(language)) }).check();
    await page.mouse.move(0, 0);
    // Inside its rounded corners: they show the blurred page behind, which is not drawn the same from run to run
    await saveHelpScreenshot(page, language, 'audience-dialog', dialog, { padding: -5 });
  },
  'share-link-dialog': (page, language) => atDemoTime(async () => {
    await page.setViewportSize({ width: 1024, height: 1100 });
    const { state } = await openSocial(page, language, '/journal?diary=1');
    mockShareLinks(state).push({
      id: 1, kind: 'entry', targetId: 1, token: 'demo', label: label(language, 'shareLinkLabelPlaceholder'),
      expiresAt: '2026-05-21T21:59:59.000Z', maxViews: 3, viewCount: 1, showMood: false, showTags: false,
      createdAt: '2026-05-14T08:00:00.000Z', lastViewedAt: '2026-05-14T09:10:00.000Z',
    });
    const card = entryCard(page, 1);
    await expect(card).toBeVisible();
    await card.getByRole('button', { name: label(language, 'moreActions') }).click();
    await page.getByRole('menuitem', { name: label(language, 'sharePrivately') }).click();
    const dialog = page.getByRole('dialog', { name: label(language, 'sharePrivatelyTitle') });
    await expect(dialog.getByText(label(language, 'shareLinkLabelPlaceholder')).last()).toBeVisible();
    await page.mouse.move(0, 0);
    // The dialog's text, from its title to the count of links (its footer sits over the page behind it)
    await saveHelpScreenshot(page, language, 'share-link-dialog', [
      dialog.getByRole('heading', { name: label(language, 'sharePrivatelyTitle') }),
      dialog.getByText(/100/),
    ], { padding: 20 });
  }),
  'share-image-dialog': async (page, language) => {
    await openEntryMenu(page, language);
    await page.getByRole('menuitem', { name: label(language, 'shareAsImage') }).click();
    const dialog = page.getByRole('dialog', { name: label(language, 'shareAsImage') });
    await expect(dialog.getByRole('img')).toBeVisible();
    await page.mouse.move(0, 0);
    // Inside its rounded corners: they show the blurred page behind, which is not drawn the same from run to run
    await saveHelpScreenshot(page, language, 'share-image-dialog', dialog, { padding: -5 });
  },
  'ai-chat-shared': async (page, language) => {
    const { state } = await openFeed(page, language);
    seedSharedAiChat(state, MAYA_MARKET, {
      sharedAt: '2026-05-14T07:00:00.000Z',
      messages: [...SHARED_CHAT[language].messages],
      otherLikes: 3,
      comments: [{
        id: 1, content: SHARED_CHAT[language].comment, createdAt: '2026-05-14T08:00:00.000Z',
        author: { ...WRITERS.sam, avatarUrl: null }, canDelete: false,
      }],
    });
    // Where a notification about the chat leads: Maya's entry, with the chat open
    await page.goto(`/feed?entry=${MAYA_MARKET}&aiChat=1`);
    const dialog = page.getByRole('dialog', { name: label(language, 'aiChatSharedTitle').replace('{username}', WRITERS.maya.username) });
    await expect(dialog.getByText(SHARED_CHAT[language].comment)).toBeVisible();
    await dialog.getByRole('button', { name: label(language, 'closeDialog') }).blur();
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'ai-chat-shared', dialog, { padding: 0 });
  },
  leaderboard: async (page, language) => {
    // Narrow enough for the lists to stack, so the most active writers come right under the header
    await page.setViewportSize({ width: 720, height: 1000 });
    await openFeed(page, language);
    await page.getByRole('button', { name: label(language, 'leaderboard') }).click();
    const board = page.locator('.leaderboard-page');
    const active = board.locator('.leaderboard-section').first();
    await expect(active.getByText(WRITERS.maya.username)).toBeVisible();
    await page.mouse.move(0, 0);
    // The header and the most active writers: the entry lists below repeat the feed
    await saveHelpScreenshot(page, language, 'leaderboard', [board.locator('.page-header'), active], { padding: 12 });
  },
};

describeShots(SHOTS);
