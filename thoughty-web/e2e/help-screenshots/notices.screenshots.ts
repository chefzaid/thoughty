import type { SetupMockAppOptions } from '../support/mockApp.shared';
import { expect } from '../support/test';
import { installFakePushManager } from '../support/fakePush';
import { mockPushDevices } from '../support/mockApp.routes.push-devices';
import { saveHelpScreenshot } from './capture';
import { openDemo, walkTitle, type DemoLanguage } from './demoJournal';
import { openSocial, ROBINS_PUBLIC_ENTRY, WRITERS } from './demoSocial';
import { atDemoTime, describeShots, label, type Shot } from './shots';

/**
 * The help centre's screenshots for notifications, emails and troubleshooting (`npm run help:screenshots`): the
 * bell with each kind of notice, the writing reminder by email turned on and on the writer's devices, and the journal
 * opened offline.
 */

type Notice = NonNullable<SetupMockAppOptions['notifications']>[number];

const WORDS = {
  en: { comment: 'That light on the water, I know exactly what you mean.', draft: 'On the train, no signal. Writing anyway.' },
  fr: { comment: 'Cette lumière sur l’eau, je vois exactement ce que tu veux dire.', draft: 'Dans le train, sans réseau. J’écris quand même.' },
  es: { comment: 'Esa luz sobre el agua, sé exactamente lo que quieres decir.', draft: 'En el tren, sin cobertura. Escribo igualmente.' },
} as const;

/** One notice of each kind about Robin's public walk and Robin's followers, newest first. */
function notices(language: DemoLanguage): Notice[] {
  const entry = { id: ROBINS_PUBLIC_ENTRY, date: '2026-05-13', index: 1, title: walkTitle(language) };
  const actor = (name: keyof typeof WRITERS) => ({ ...WRITERS[name], avatarUrl: null });
  const base = { comment: null, conversation: null, moderation: null, aiAccess: null, diary: null };
  return [
    { ...base, id: 'followRequest:5', type: 'followRequest', createdAt: '2026-05-14T08:10:00.000Z', unread: true, actor: actor('ines'), entry: null },
    { ...base, id: 'comment:7', type: 'comment', createdAt: '2026-05-14T07:45:00.000Z', unread: true, actor: actor('maya'), entry, comment: { id: 7, excerpt: WORDS[language].comment } },
    { ...base, id: 'entryLike:12', type: 'entryLike', createdAt: '2026-05-14T06:30:00.000Z', unread: true, actor: actor('sam'), entry },
    { ...base, id: 'commentLike:9', type: 'commentLike', createdAt: '2026-05-13T21:00:00.000Z', unread: false, actor: actor('sam'), entry, comment: { id: 9, excerpt: '' } },
    { ...base, id: 'follow:4', type: 'follow', createdAt: '2026-05-13T12:00:00.000Z', unread: false, actor: actor('lena'), entry: null },
  ];
}

const SHOTS: Record<string, Shot> = {
  'notifications-bell': async (page, language) => {
    await openSocial(page, language, '/journal?diary=1', { notifications: notices(language), conversations: [] });
    await expect(page.locator('.nav-notifications-badge')).toBeVisible();
    await page.locator('.nav-notifications-btn').click();
    const panel = page.locator('.nav-notifications-panel');
    await expect(panel.locator('.nav-notification')).toHaveCount(5);
    await page.mouse.move(0, 0);
    // The list alone: the page under it shows through at its edges
    await saveHelpScreenshot(page, language, 'notifications-bell', panel, { padding: 4 });
  },
  'email-settings': async (page, language) => {
    await openDemo(page, language, '/profile', {
      writingReminderEmail: { enabled: true, deliveryHour: 20, timeZone: 'Europe/Paris', diaryId: null, nextSendAt: '2026-05-14T18:00:00.000Z' },
    });
    const section = page.locator('#writing-reminder-email');
    await expect(section.getByText(label(language, 'writingReminderEmailPrivacy'))).toBeVisible();
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'email-settings', section, { padding: 8 });
  },
  'writing-reminder-device': (page, language) => atDemoTime(async () => {
    // The e2e build registers no service worker: a fake Push API subscribes, with notifications allowed
    await page.context().grantPermissions(['notifications']);
    await installFakePushManager(page);
    const { state } = await openDemo(page, language, '/profile', {
      writingReminderEmail: { enabled: false, deliveryHour: 20, timeZone: 'Europe/Paris', diaryId: null, nextSendAt: null },
    });
    mockPushDevices(state).devices.push({
      id: 7, endpoint: 'https://web.push.apple.com/demo-phone', browser: 'Safari', system: 'iOS', createdAt: '2026-05-02T19:12:00.000Z',
    });
    await page.reload();
    const section = page.locator('#writing-reminder-device');
    const toggle = section.getByRole('switch', { name: label(language, 'writingReminderPushEnable') });
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-checked', 'true');
    await expect(section.getByText(label(language, 'writingReminderPushThisDevice'), { exact: true })).toBeVisible();
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'writing-reminder-device', section, { padding: 8 });
  }),
  'offline-notice': async (page, language) => {
    await openDemo(page, language, '/journal?diary=1');
    await expect(page.locator('#entry-1')).toBeVisible();
    // Thoughty out of reach: every API request fails as it does without a connection, after the mock API's routes
    // (the API's own paths only: the dev server serves the app's modules from src/services/api/ too)
    await page.route((url) => url.pathname.startsWith('/api/'), (route) => route.abort('internetdisconnected'));
    await page.reload();
    const notice = page.getByTestId('offline-notice');
    await expect(notice).toBeVisible();
    const field = page.getByPlaceholder(label(language, 'whatsOnYourMind'));
    await field.fill(WORDS[language].draft);
    await expect(page.getByTestId('composer-draft-status')).toBeVisible();
    await field.blur();
    await page.mouse.move(0, 0);
    await saveHelpScreenshot(page, language, 'offline-notice', [notice, page.locator('form').first()], { padding: 12 });
  },
};

describeShots(SHOTS);
