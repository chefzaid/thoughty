import { describe, expect, it, vi } from 'vitest';

import {
  appPath,
  handleNotificationClick,
  openNotificationTarget,
  readAppNotification,
  showPushNotification,
  type NotificationScopeLike,
  type WindowClientLike,
} from './pushNotifications';

const ORIGIN = 'https://thoughty.example';

function windowClient(url: string, navigate = vi.fn(async () => undefined)): WindowClientLike & { focus: ReturnType<typeof vi.fn>; navigate: typeof navigate } {
  return { url, focus: vi.fn(async () => undefined), navigate };
}

function fakeScope(windows: WindowClientLike[] = []) {
  return {
    location: { origin: ORIGIN },
    registration: { showNotification: vi.fn(async () => undefined) },
    clients: { matchAll: vi.fn(async () => windows), openWindow: vi.fn(async () => undefined) },
  } satisfies NotificationScopeLike;
}

/** An event whose `waitUntil` promise the test can wait on. */
function extendable<T extends object>(fields: T) {
  const pending: Promise<unknown>[] = [];
  return { event: { ...fields, waitUntil: (promise: Promise<unknown>) => pending.push(promise) } as never, settled: () => Promise.all(pending) };
}

describe('appPath', () => {
  it('keeps a path of the app with its query, and sends anything else to the journal', () => {
    expect(appPath('/journal?diary=4', ORIGIN)).toBe('/journal?diary=4');
    expect(appPath('https://evil.example/journal', ORIGIN)).toBe('/journal');
    expect(appPath('//evil.example/journal', ORIGIN)).toBe('/journal');
    expect(appPath('/\\evil.example/journal', ORIGIN)).toBe('/journal');
    expect(appPath('javascript:alert(1)', ORIGIN)).toBe('/journal');
    expect(appPath(4, ORIGIN)).toBe('/journal');
  });
});

describe('readAppNotification', () => {
  it('reads the title, body, page and tag the API sent', () => {
    const data = { json: () => ({ title: 'Time to write', body: 'A few lines are enough.', url: '/journal?diary=4', tag: 'writing-reminder-4' }) };

    expect(readAppNotification(data, ORIGIN)).toEqual({ title: 'Time to write', body: 'A few lines are enough.', url: '/journal?diary=4', tag: 'writing-reminder-4' });
  });

  it('still shows a notification for a message it cannot read', () => {
    const fallback = { title: 'Thoughty', body: '', url: '/journal', tag: 'thoughty' };
    expect(readAppNotification(null, ORIGIN)).toEqual(fallback);
    expect(readAppNotification({ json: () => { throw new SyntaxError('not JSON'); } }, ORIGIN)).toEqual(fallback);
    expect(readAppNotification({ json: () => 'text' }, ORIGIN)).toEqual(fallback);
  });
});

describe('showPushNotification', () => {
  it('shows the message with the app’s icon, keeping the page to open', async () => {
    const scope = fakeScope();
    const { event, settled } = extendable({ data: { json: () => ({ title: 'Time to write', body: 'Go', url: '/journal', tag: 't' }) } });

    showPushNotification(event, scope);
    await settled();

    expect(scope.registration.showNotification).toHaveBeenCalledWith('Time to write', {
      body: 'Go', tag: 't', icon: '/icon-192.png', badge: '/icon-192.png', data: { url: '/journal' },
    });
  });
});

describe('opening the app from a notification', () => {
  it('focuses a window already on the page', async () => {
    const onPage = windowClient(`${ORIGIN}/journal?diary=4`);
    const scope = fakeScope([windowClient(`${ORIGIN}/stats`), onPage]);

    await openNotificationTarget(scope, '/journal?diary=4');

    expect(onPage.focus).toHaveBeenCalled();
    expect(scope.clients.openWindow).not.toHaveBeenCalled();
  });

  it('moves an open window of the app to the page, ignoring other sites’ windows', async () => {
    const other = windowClient('https://elsewhere.example/');
    const open = windowClient(`${ORIGIN}/stats`);
    const scope = fakeScope([other, open]);

    await openNotificationTarget(scope, '/journal?diary=4');

    expect(open.focus).toHaveBeenCalled();
    expect(open.navigate).toHaveBeenCalledWith(`${ORIGIN}/journal?diary=4`);
    expect(other.focus).not.toHaveBeenCalled();
  });

  it('opens a window when none is open, or when the open one cannot be moved', async () => {
    const empty = fakeScope();
    await openNotificationTarget(empty, '/journal');
    expect(empty.clients.openWindow).toHaveBeenCalledWith(`${ORIGIN}/journal`);

    const uncontrolled = windowClient(`${ORIGIN}/stats`, vi.fn(async () => { throw new TypeError('not controlled'); }));
    const scope = fakeScope([uncontrolled]);
    await openNotificationTarget(scope, '/journal');
    expect(scope.clients.openWindow).toHaveBeenCalledWith(`${ORIGIN}/journal`);
  });

  it('closes the notification and opens its page, the journal when it names none of the app’s', async () => {
    const scope = fakeScope();
    const close = vi.fn();
    const { event, settled } = extendable({ notification: { data: { url: 'https://evil.example/' }, close } });

    handleNotificationClick(event, scope);
    await settled();

    expect(close).toHaveBeenCalled();
    expect(scope.clients.openWindow).toHaveBeenCalledWith(`${ORIGIN}/journal`);
  });
});
