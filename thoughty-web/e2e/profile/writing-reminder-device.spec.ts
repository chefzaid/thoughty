import AxeBuilder from '../support/axe';
import { test, expect, type Page } from '../support/test';
import { setupMockApp } from '../support/mockApp';
import { mockPushDevices } from '../support/mockApp.routes.push-devices';
import { installFakePushManager } from '../support/fakePush';

/**
 * The writing reminder on the writer's devices (Profile). The e2e build registers no service worker, so a fake
 * Push API stands in for the browser's (`installFakePushManager`): what is tested is the permission asked on
 * turning it on, the subscription saved and listed, turning it off and removing a device. The service worker's
 * push and click handling is covered by its unit tests (`src/serviceWorker/pushNotifications.test.ts`).
 */
async function expectNoAccessibilityViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .include('#writing-reminder-email')
    .include('#writing-reminder-device')
    .analyze();
  expect(results.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }))).toEqual([]);
}

test.describe('Writing reminder on your devices', () => {
  test.use({ timezoneId: 'Europe/Paris' });

  test('sits after the email, asks for permission when turned on, lists this device and turns it off again', async ({ page, context }) => {
    await context.grantPermissions(['notifications']);
    await installFakePushManager(page);
    const { state } = await setupMockApp(page, { startAuthenticated: true });
    await page.goto('/profile');

    await expect(page.locator('#writing-reminder-email + #writing-reminder-device')).toHaveCount(1);
    const section = page.getByRole('region', { name: 'Writing reminder on your devices' });
    const toggle = section.getByRole('switch', { name: 'Writing reminder on this device' });
    await expect(toggle).toHaveAttribute('aria-checked', 'false');
    await expect(section.getByText(/nothing from your journal/)).toBeVisible();

    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-checked', 'true');
    const devices = section.getByRole('list', { name: 'Devices with the reminder' });
    await expect(devices.getByRole('listitem')).toHaveCount(1);
    await expect(devices.getByText('Chrome on Linux')).toBeVisible();
    await expect(devices.getByText('This device')).toBeVisible();
    // The schedule is saved, in the writer's time zone (the browser's here), with the email still off
    expect(state.writingReminderEmail).toMatchObject({ enabled: false, deliveryHour: 20, timeZone: 'Europe/Paris' });
    const email = page.getByRole('region', { name: 'Writing reminder by email' });
    await expect(email.getByText('This hour and diary are also those of the reminder on your devices.')).toBeVisible();
    await expect(email.getByLabel('Delivery time')).toHaveValue('20');
    await expectNoAccessibilityViolations(page);

    await page.reload();
    await expect(toggle).toHaveAttribute('aria-checked', 'true');

    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-checked', 'false');
    await expect(section.getByRole('list')).toHaveCount(0);
    expect(mockPushDevices(state).devices).toEqual([]);
    await expect(email.getByLabel('Delivery time')).toHaveCount(0);
  });

  test('turns on in French and removes another device', async ({ page, context }) => {
    await context.grantPermissions(['notifications']);
    await installFakePushManager(page);
    const { state } = await setupMockApp(page, { startAuthenticated: true, config: { language: 'fr' } });
    mockPushDevices(state).devices.push({
      id: 7, endpoint: 'https://web.push.apple.com/QGd8xRZ5', browser: 'Safari', system: 'iOS', createdAt: '2026-11-20T08:00:00.000Z',
    });
    await page.goto('/profile');

    const section = page.getByRole('region', { name: 'Rappel d’écriture sur vos appareils' });
    const toggle = section.getByRole('switch', { name: 'Rappel d’écriture sur cet appareil' });
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-checked', 'true');
    await expect(section.getByText('Chrome sur Linux')).toBeVisible();
    await expectNoAccessibilityViolations(page);

    await section.getByRole('button', { name: /^Retirer Safari sur iOS, ajouté le / }).click();
    await expect(section.getByText('Safari sur iOS', { exact: true })).toHaveCount(0);
    await expect(section.getByRole('status')).toHaveText('Safari sur iOS ne recevra plus le rappel.');
    expect(mockPushDevices(state).devices.map((device) => device.browser)).toEqual(['Chrome']);
  });

  test('says when notifications are blocked, and subscribes nothing', async ({ page, context }) => {
    await context.clearPermissions();
    await installFakePushManager(page);
    const { state } = await setupMockApp(page, { startAuthenticated: true });
    await page.goto('/profile');

    const section = page.getByRole('region', { name: 'Writing reminder on your devices' });
    await section.getByRole('switch', { name: 'Writing reminder on this device' }).click();
    await expect(section.getByRole('alert')).toContainText('Notifications are blocked for Thoughty in this browser.');
    expect(mockPushDevices(state).devices).toEqual([]);
  });

  test('says when the server or the browser cannot do it', async ({ page }) => {
    // No fake Push API: the e2e build registers no service worker, as the dev server does not
    const { state } = await setupMockApp(page, { startAuthenticated: true });
    await page.goto('/profile');
    const section = page.getByRole('region', { name: 'Writing reminder on your devices' });
    await expect(section.getByText(/This browser can’t show Thoughty’s notifications here/)).toBeVisible();
    await expect(section.getByRole('switch')).toHaveCount(0);
    await expectNoAccessibilityViolations(page);

    mockPushDevices(state).available = false;
    await page.reload();
    await expect(section.getByText('Reminders on devices aren’t available on this server.')).toBeVisible();
    await expect(section.getByRole('switch')).toHaveCount(0);
  });
});
