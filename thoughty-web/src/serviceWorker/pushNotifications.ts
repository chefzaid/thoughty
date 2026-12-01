import type { ExtendableEventLike } from './serviceWorkerCore';

/**
 * The service worker's side of web push (the writing reminder on the writer's devices): showing each message the
 * API sends (`thoughty-server/src/modules/push-notifications/push-delivery.service.ts`, encrypted for this browser
 * and decrypted by it), and opening the app where a click on it leads.
 */

export interface PushEventLike extends ExtendableEventLike {
  readonly data: { json(): unknown } | null;
}

export interface NotificationClickEventLike extends ExtendableEventLike {
  readonly notification: { readonly data: unknown; close(): void };
}

export interface WindowClientLike {
  readonly url: string;
  focus(): Promise<unknown>;
  navigate(url: string): Promise<unknown>;
}

/** What the worker needs of its global scope for notifications. */
export interface NotificationScopeLike {
  readonly location: { readonly origin: string };
  readonly registration: { showNotification(title: string, options: NotificationOptions): Promise<void> };
  readonly clients: {
    matchAll(options: { type: 'window'; includeUncontrolled: boolean }): Promise<readonly WindowClientLike[]>;
    openWindow(url: string): Promise<unknown>;
  };
}

export interface AppNotification {
  readonly title: string;
  readonly body: string;
  /** The app path a click opens. */
  readonly url: string;
  readonly tag: string;
}

/** Where a click goes when a message names nowhere (or somewhere off the app): the journal. */
export const DEFAULT_NOTIFICATION_PATH = '/journal';
const ICON = '/icon-192.png';

/** A path on the app's own origin, with its query; anything else (another site, a script URL) gives the journal. */
export function appPath(value: unknown, origin: string): string {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//')) return DEFAULT_NOTIFICATION_PATH;
  try {
    const url = new URL(value, origin);
    return url.origin === origin ? `${url.pathname}${url.search}` : DEFAULT_NOTIFICATION_PATH;
  } catch {
    return DEFAULT_NOTIFICATION_PATH;
  }
}

const text = (value: unknown, fallback: string): string => (typeof value === 'string' && value.trim() ? value : fallback);

/**
 * The notification a push message asks for. A message the worker cannot read still shows one (browsers require
 * a visible notification for each push): "Thoughty", opening the journal.
 */
export function readAppNotification(data: PushEventLike['data'], origin: string): AppNotification {
  let message: Record<string, unknown> = {};
  try {
    const parsed = data?.json();
    if (parsed && typeof parsed === 'object') message = parsed as Record<string, unknown>;
  } catch {
    // An unreadable payload: the fallback below
  }
  return {
    title: text(message.title, 'Thoughty'),
    body: text(message.body, ''),
    url: appPath(message.url, origin),
    tag: text(message.tag, 'thoughty'),
  };
}

export function showPushNotification(event: PushEventLike, scope: NotificationScopeLike): void {
  const notification = readAppNotification(event.data, scope.location.origin);
  event.waitUntil(scope.registration.showNotification(notification.title, {
    body: notification.body,
    tag: notification.tag,
    icon: ICON,
    badge: ICON,
    data: { url: notification.url },
  }));
}

/**
 * Brings the app to the notification's page: a window already on it is focused, else an open window of the app is
 * focused and moved there, else a new one opens. A window this worker does not control cannot be moved, so a new
 * one opens instead.
 */
export async function openNotificationTarget(scope: NotificationScopeLike, path: string): Promise<void> {
  const target = new URL(path, scope.location.origin).href;
  const windows = await scope.clients.matchAll({ type: 'window', includeUncontrolled: true });
  const appWindows = windows.filter((client) => new URL(client.url).origin === scope.location.origin);
  const onTarget = appWindows.find((client) => client.url === target);
  if (onTarget) {
    await onTarget.focus();
    return;
  }
  const open = appWindows[0];
  if (open) {
    try {
      await open.focus();
      await open.navigate(target);
      return;
    } catch {
      // Not controlled by this worker: open a window instead
    }
  }
  await scope.clients.openWindow(target);
}

export function handleNotificationClick(event: NotificationClickEventLike, scope: NotificationScopeLike): void {
  event.notification.close();
  const data = event.notification.data as { url?: unknown } | null;
  event.waitUntil(openNotificationTarget(scope, appPath(data?.url, scope.location.origin)));
}
