import type { Page } from '@playwright/test';

/** The endpoint the fake push subscription has: Firebase Cloud Messaging's, as Chrome's would be. */
export const FAKE_PUSH_ENDPOINT = 'https://fcm.googleapis.com/fcm/send/e2e-device:APA91bG';

/**
 * Gives the page a service worker registration whose Push API subscribes without a push service. The e2e build
 * registers no service worker (only a production build does), and a headless browser reaches no push service, so
 * subscribing through the real Push API cannot be tested here; this stands in for it from the page's first script.
 * The subscription lasts across reloads (sessionStorage), as the browser's does. Notification permission comes from
 * the context (`context.grantPermissions(['notifications'])`): the page's own `Notification.requestPermission` runs.
 */
export async function installFakePushManager(page: Page, endpoint = FAKE_PUSH_ENDPOINT): Promise<void> {
  await page.addInitScript((subscribedEndpoint) => {
    const STORAGE_KEY = 'e2e-fake-push-subscription';
    const keyOf = () => sessionStorage.getItem(STORAGE_KEY);
    const subscription = () => ({
      endpoint: subscribedEndpoint,
      expirationTime: null,
      options: { userVisibleOnly: true, applicationServerKey: null },
      toJSON: () => ({ endpoint: subscribedEndpoint, expirationTime: null, keys: { p256dh: 'BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM', auth: 'tBHItJI5svbpez7KI4CCXg' } }),
      unsubscribe: async () => {
        sessionStorage.removeItem(STORAGE_KEY);
        return true;
      },
    });
    const pushManager = {
      getSubscription: async () => (keyOf() ? subscription() : null),
      subscribe: async () => {
        sessionStorage.setItem(STORAGE_KEY, '1');
        return subscription();
      },
    };
    const container = navigator.serviceWorker;
    if (!container) return;
    container.getRegistration = async () => ({ pushManager }) as unknown as ServiceWorkerRegistration;
  }, endpoint);
}
