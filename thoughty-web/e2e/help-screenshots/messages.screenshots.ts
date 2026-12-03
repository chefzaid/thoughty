import type { Page } from '@playwright/test';

import { expect } from '../support/test';
import { saveHelpScreenshot } from './capture';
import type { DemoLanguage } from './demoJournal';
import { CONVERSATION_WITH_MAYA, GROUP, groupName, openSocial, ROBINS_PUBLIC_ENTRY, WRITERS } from './demoSocial';
import { describeShots, entryCard, label, type Shot } from './shots';

/**
 * The help centre's screenshots for messages (`npm run help:screenshots`), over the social demo (`demoSocial.ts`):
 * a conversation with Maya holding a shared entry, the group Robin made, Ines's message request, sharing an entry
 * in a message, and the bell with the unread messages.
 */

const WORDS = {
  en: { discuss: 'This is the walk I told you about. Sunday?' },
  fr: { discuss: 'C’est la balade dont je te parlais. Dimanche ?' },
  es: { discuss: 'Es el paseo del que te hablé. ¿El domingo?' },
} as const;

const thread = (page: Page) => page.locator('.messages-thread');

async function openConversation(page: Page, language: DemoLanguage, id: number) {
  await openSocial(page, language, `/messages?conversation=${id}`);
  await expect(thread(page).locator('.messages-log')).toBeVisible();
}

const SHOTS: Record<string, Shot> = {
  'messages-conversation': async (page, language) => {
    await openConversation(page, language, CONVERSATION_WITH_MAYA);
    await expect(thread(page).getByRole('link', { name: label(language, 'messageSharedEntryOpen') })).toBeVisible();
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'messages-conversation', page.locator('.messages-layout'), { padding: 12 });
  },
  'messages-group': async (page, language) => {
    await openConversation(page, language, GROUP);
    await expect(thread(page).getByText(groupName(language)).first()).toBeVisible();
    await expect(page.locator('.messages-group-members')).toContainText(WRITERS.sam.username);
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'messages-group', thread(page), { padding: 12 });
  },
  'message-request': async (page, language) => {
    await openSocial(page, language, '/messages');
    await page.getByRole('tab', { name: new RegExp(label(language, 'messageRequestsTab')) }).click();
    await page.getByRole('button', { name: new RegExp(WRITERS.ines.username) }).click();
    await expect(thread(page).getByRole('button', { name: label(language, 'messageRequestAccept'), exact: true })).toBeVisible();
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'message-request', page.locator('.messages-layout'), { padding: 12 });
  },
  'discuss-with-someone': async (page, language) => {
    await openSocial(page, language, '/journal?diary=1');
    const card = entryCard(page, ROBINS_PUBLIC_ENTRY);
    await expect(card).toBeVisible();
    await card.getByRole('button', { name: label(language, 'discussThisEntry') }).click();
    await page.getByRole('menuitem', { name: label(language, 'discussWithSomeone') }).click();
    const dialog = page.getByRole('dialog', { name: label(language, 'discussWithSomeoneTitle') });
    await dialog.getByRole('radio', { name: WRITERS.maya.username }).check();
    const message = dialog.getByLabel(label(language, 'discussWithSomeoneMessage'));
    await message.fill(WORDS[language].discuss);
    await message.blur();
    await page.mouse.move(0, 0);
    // Inside its rounded corners: they show the blurred page behind, which is not drawn the same from run to run
    await saveHelpScreenshot(page, language, 'discuss-with-someone', dialog, { padding: -5 });
  },
  'messages-bell': async (page, language) => {
    await openSocial(page, language, '/journal?diary=1');
    const bell = page.locator('.nav-notifications-btn');
    await expect(page.locator('.nav-notifications-badge')).toBeVisible();
    await bell.click();
    const panel = page.locator('.nav-notifications-panel');
    await expect(panel.locator('.nav-notification').first()).toBeVisible();
    await page.mouse.move(0, 0);
    // The list alone: the page under it shows through at its edges
    await saveHelpScreenshot(page, language, 'messages-bell', panel, { padding: 4 });
  },
};

describeShots(SHOTS);
