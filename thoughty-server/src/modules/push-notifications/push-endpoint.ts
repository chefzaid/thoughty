import { createHash } from 'node:crypto';

/**
 * The browser vendors' push services a subscription may point at, by host or parent domain: Chrome and the
 * browsers built on it (Firebase Cloud Messaging), Firefox (Mozilla's autopush), Edge (Windows Push
 * Notification Services) and Safari (Apple's push service). The worker posts to the endpoint, so any other
 * address is refused: a subscription could otherwise make the server call a host of the writer's choosing.
 */
const PUSH_SERVICE_HOSTS = ['fcm.googleapis.com', 'updates.push.services.mozilla.com'] as const;
const PUSH_SERVICE_DOMAINS = ['notify.windows.com', 'push.apple.com'] as const;

/** Whether an endpoint is an https address on a known push service, on the default port, without credentials. */
export function isKnownPushService(endpoint: string): boolean {
  let url: URL;
  try {
    url = new URL(endpoint);
  } catch {
    return false;
  }
  if (url.protocol !== 'https:' || url.port !== '' || url.username !== '' || url.password !== '') {
    return false;
  }
  const host = url.hostname.toLowerCase();
  return (
    (PUSH_SERVICE_HOSTS as readonly string[]).includes(host) ||
    PUSH_SERVICE_DOMAINS.some((domain) => host.endsWith(`.${domain}`))
  );
}

/** The push service an endpoint belongs to (`https://fcm.googleapis.com`), the most the data download shows of it. */
export function pushServiceOrigin(endpoint: string): string {
  return new URL(endpoint).origin;
}

/** SHA-256 (hex) of an endpoint, which lets the browser holding it find its own device in the list. */
export function hashEndpoint(endpoint: string): string {
  return createHash('sha256').update(endpoint).digest('hex');
}
