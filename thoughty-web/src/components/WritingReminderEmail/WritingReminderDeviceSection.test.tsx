import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { OptInEmailSettings, PushDevices } from '../../services/api';
import { createTestQueryClient } from '../../test/queryClient';
import { getTranslation, type Language } from '../../utils/translations';
import { hashEndpoint } from '../../utils/webPush';
import WritingReminderDeviceSection from './WritingReminderDeviceSection';

// One mock for both services the section uses: the devices' and the writing reminder's schedule
const service = vi.hoisted(() => ({ list: vi.fn(), add: vi.fn(), remove: vi.fn(), get: vi.fn(), save: vi.fn() }));
vi.mock('../../hooks/useAuthenticatedService', () => ({ useAuthenticatedService: () => service }));
vi.mock('../../utils/timeZone', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../utils/timeZone')>()),
  writersTimeZone: () => 'Europe/Paris',
}));

const KEY = 'BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZJjSgSnfckjBJuBkr3qBUYIHBQFLXYp5Nksh8U';
const PHONE = 'https://fcm.googleapis.com/fcm/send/phone';
const LAPTOP = 'https://updates.push.services.mozilla.com/wpush/v2/laptop';

const schedule = (overrides: Partial<OptInEmailSettings> = {}): OptInEmailSettings => ({
  enabled: false, deliveryHour: 20, timeZone: 'Europe/Paris', diaryId: null, nextSendAt: null, emailAvailable: true, ...overrides,
});

async function devices(endpoints: string[], overrides: Partial<PushDevices> = {}): Promise<PushDevices> {
  return {
    available: true,
    publicKey: KEY,
    devices: await Promise.all(endpoints.map(async (endpoint, index) => ({
      id: index + 1,
      browser: index === 0 ? 'Chrome' : null,
      system: index === 0 ? 'Android' : null,
      createdAt: '2026-12-01T18:04:00.000Z',
      endpointHash: await hashEndpoint(endpoint),
    }))),
    ...overrides,
  };
}

/** The browser: notification permission, and a service worker registration with a Push API that remembers its subscription. */
function fakeBrowser({ permission = 'granted' as NotificationPermission, subscribed = null as string | null } = {}) {
  let current: { endpoint: string; unsubscribe: ReturnType<typeof vi.fn> } | null = null;
  const make = (endpoint: string) => {
    const subscription = {
      endpoint,
      options: { applicationServerKey: null },
      toJSON: () => ({ endpoint, keys: { p256dh: 'p256', auth: 'secret' } }),
      unsubscribe: vi.fn(async () => {
        current = null;
        return true;
      }),
    };
    current = subscription;
    return subscription;
  };
  if (subscribed) make(subscribed);
  const pushManager = { getSubscription: vi.fn(async () => current), subscribe: vi.fn(async () => make(PHONE)) };
  const requestPermission = vi.fn(async () => permission);
  vi.stubGlobal('Notification', Object.assign(function Notification() {}, { requestPermission }));
  vi.stubGlobal('PushManager', function PushManager() {});
  Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: { getRegistration: vi.fn(async () => ({ pushManager })) } });
  return { pushManager, requestPermission, current: () => current };
}

function renderSection(language: Language = 'en') {
  const t = (key: string, params?: Record<string, string | number>) => getTranslation(language, key, params);
  render(
    <QueryClientProvider client={createTestQueryClient()}>
      <WritingReminderDeviceSection isDark={false} language={language} t={t} />
    </QueryClientProvider>,
  );
}

describe('WritingReminderDeviceSection', () => {
  beforeEach(async () => {
    service.get.mockResolvedValue({ data: schedule(), error: null });
    service.save.mockImplementation(async (changes) => ({ data: schedule(changes), error: null }));
    service.list.mockResolvedValue({ data: await devices([]), error: null });
    service.add.mockResolvedValue({ data: await devices([PHONE]), error: null });
    service.remove.mockResolvedValue({ data: await devices([]), error: null });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    Reflect.deleteProperty(navigator, 'serviceWorker');
    vi.clearAllMocks();
  });

  it('asks for permission only when turned on, then subscribes this device and lists it as this device', async () => {
    const browser = fakeBrowser();
    renderSection();

    const toggle = await screen.findByRole('switch', { name: 'Writing reminder on this device' });
    expect(toggle).toHaveAttribute('aria-checked', 'false');
    expect(browser.requestPermission).not.toHaveBeenCalled();

    fireEvent.click(toggle);

    await waitFor(() => expect(toggle).toHaveAttribute('aria-checked', 'true'));
    expect(browser.requestPermission).toHaveBeenCalledTimes(1);
    expect(browser.pushManager.subscribe).toHaveBeenCalledWith(expect.objectContaining({ userVisibleOnly: true }));
    expect(service.add).toHaveBeenCalledWith({ endpoint: PHONE, keys: { p256dh: 'p256', auth: 'secret' } });
    // The schedule is saved as it stands, so it exists at the writer's hour
    expect(service.save).toHaveBeenCalledWith({ enabled: false, deliveryHour: 20, diaryId: null });
    const list = screen.getByRole('list', { name: 'Devices with the reminder' });
    expect(within(list).getByText('Chrome on Android')).toBeInTheDocument();
    expect(within(list).getByText('This device')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('The writing reminder is on for this device.');
  });

  it('saves the reminder’s schedule first, before subscribing the device', async () => {
    fakeBrowser();
    service.get.mockResolvedValue({ data: schedule(), error: null });
    renderSection();

    fireEvent.click(await screen.findByRole('switch', { name: 'Writing reminder on this device' }));

    await waitFor(() => expect(service.add).toHaveBeenCalled());
    expect(service.save).toHaveBeenCalledWith({ enabled: false, deliveryHour: 20, diaryId: null });
    expect(service.save.mock.invocationCallOrder[0]).toBeLessThan(service.add.mock.invocationCallOrder[0] ?? 0);
  });

  it('says so when notifications are blocked, and subscribes nothing', async () => {
    const browser = fakeBrowser({ permission: 'denied' });
    renderSection();

    fireEvent.click(await screen.findByRole('switch', { name: 'Writing reminder on this device' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Notifications are blocked for Thoughty in this browser.');
    expect(browser.pushManager.subscribe).not.toHaveBeenCalled();
    expect(service.add).not.toHaveBeenCalled();
  });

  it('drops the browser’s subscription when the API refuses it, and says why', async () => {
    const browser = fakeBrowser();
    service.add.mockResolvedValue({ data: null, error: 'apiError_PUSH_SERVICE_UNSUPPORTED' });
    renderSection();

    fireEvent.click(await screen.findByRole('switch', { name: 'Writing reminder on this device' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('This browser’s notification service isn’t supported.');
    expect(browser.current()).toBeNull();
  });

  it('knows this device among the writer’s, turns it off here, and removes another device', async () => {
    const browser = fakeBrowser({ subscribed: PHONE });
    service.list.mockResolvedValue({ data: await devices([PHONE, LAPTOP]), error: null });
    service.remove.mockImplementation(async (id: number) => ({ data: await devices(id === 1 ? [LAPTOP] : [PHONE]), error: null }));
    renderSection();

    const toggle = await screen.findByRole('switch', { name: 'Writing reminder on this device' });
    await waitFor(() => expect(toggle).toHaveAttribute('aria-checked', 'true'));
    const other = screen.getByRole('button', { name: /^Remove A browser on an unknown system, added / });

    fireEvent.click(other);
    await waitFor(() => expect(service.remove).toHaveBeenCalledWith(2));
    expect(await screen.findByRole('status')).toHaveTextContent('A browser on an unknown system won’t get the reminder anymore.');
    expect(browser.current()).not.toBeNull();

    fireEvent.click(toggle);
    await waitFor(() => expect(toggle).toHaveAttribute('aria-checked', 'false'));
    expect(service.remove).toHaveBeenLastCalledWith(1);
    expect(browser.current()).toBeNull();
  });

  it('says reminders on devices are unavailable on a server without keys, and in a browser that cannot show them', async () => {
    fakeBrowser();
    service.list.mockResolvedValue({ data: await devices([], { available: false, publicKey: null }), error: null });
    renderSection('fr');
    expect(await screen.findByText('Les rappels sur les appareils ne sont pas disponibles sur ce serveur.')).toBeInTheDocument();
    expect(screen.queryByRole('switch')).not.toBeInTheDocument();
  });

  it('tells a browser without a service worker that it cannot show notifications here', async () => {
    renderSection();

    expect(await screen.findByText(/This browser can’t show Thoughty’s notifications here/)).toBeInTheDocument();
    expect(screen.queryByRole('switch')).not.toBeInTheDocument();
  });

  it.each([
    ['a failed load', { data: null, error: 'writingReminderPushLoadFailed' }],
    ['an answer without its list', { data: {}, error: null }],
  ])('says when the devices cannot be loaded: %s', async (_case, answer) => {
    fakeBrowser();
    service.list.mockResolvedValue(answer);
    renderSection();

    expect(await screen.findByRole('alert')).toHaveTextContent('Your devices could not be loaded.');
  });
});
