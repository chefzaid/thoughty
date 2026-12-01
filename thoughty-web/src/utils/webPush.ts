import type { PushSubscriptionPayload } from '../services/api';

/**
 * The browser side of "Writing reminder on this device": whether this browser can receive Thoughty's
 * notifications, and subscribing it with the Push API through the app's service worker (`/sw.js`, which
 * shows them: `serviceWorker/pushNotifications.ts`). Only a production build registers that worker, so on
 * the dev server, and in a browser without the Push API or notifications, there is no registration.
 */

/** The browser's service worker registration that can subscribe, or null when this browser cannot get notifications. */
export async function pushRegistration(): Promise<ServiceWorkerRegistration | null> {
  const container = globalThis.navigator?.serviceWorker;
  if (!container || !('Notification' in globalThis) || !('PushManager' in globalThis)) return null;
  try {
    const registration = await container.getRegistration('/');
    return registration?.pushManager ? registration : null;
  } catch {
    return null;
  }
}

/** A base64url key (the server's VAPID public key) as the bytes `applicationServerKey` takes. */
export function base64UrlToBytes(value: string): Uint8Array<ArrayBuffer> {
  const base64 = value.replaceAll('-', '+').replaceAll('_', '/').padEnd(Math.ceil(value.length / 4) * 4, '=');
  const binary = atob(base64);
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let index = 0; index < binary.length; index++) bytes[index] = binary.codePointAt(index) ?? 0;
  return bytes;
}

function sameBytes(left: ArrayBuffer | null | undefined, right: Uint8Array): boolean {
  if (!left || left.byteLength !== right.byteLength) return false;
  const view = new Uint8Array(left);
  return view.every((byte, index) => byte === right[index]);
}

/**
 * This browser's subscription for the server's key: the one it has, or a new one. One made for another key
 * (the server's keys changed) is dropped first, as the browser allows one subscription per worker.
 */
export async function subscribeThisDevice(registration: ServiceWorkerRegistration, publicKey: string): Promise<PushSubscription> {
  const key = base64UrlToBytes(publicKey);
  const existing = await registration.pushManager.getSubscription();
  if (existing && sameBytes(existing.options.applicationServerKey, key)) return existing;
  await existing?.unsubscribe();
  return registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
}

/** What the API keeps of a subscription: its endpoint and keys (`PushSubscription.toJSON()`, without its expiry). */
export function subscriptionPayload(subscription: PushSubscription): PushSubscriptionPayload | null {
  const { endpoint, keys } = subscription.toJSON();
  if (!endpoint || !keys?.p256dh || !keys.auth) return null;
  return { endpoint, keys: { p256dh: keys.p256dh, auth: keys.auth } };
}

/** SHA-256 (hex) of an endpoint, as the API lists each device's (`endpointHash`), to find this device among them. */
export async function hashEndpoint(endpoint: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(endpoint));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}
