import { useCallback, useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuthenticatedService } from '../../hooks/useAuthenticatedService';
import { createPushDevicesService, createWritingReminderEmailService, type PushDevices } from '../../services/api';
import { browserTimeZone } from '../../utils/timeZone';
import { hashEndpoint, pushRegistration, subscribeThisDevice, subscriptionPayload } from '../../utils/webPush';
import { useOptInEmail } from '../OptInEmail/useOptInEmail';
import { PUSH_DEVICES_QUERY_KEY, WRITING_REMINDER_EMAIL_QUERY_KEY } from './writingReminderQuery';

/** Whether this browser can get Thoughty's notifications: still looking, no, or yes with the worker to subscribe through. */
export type PushSupport =
  | { readonly state: 'checking' }
  | { readonly state: 'unsupported' }
  | { readonly state: 'supported'; readonly registration: ServiceWorkerRegistration };

/** The outcome of an action: done, or the translation key (or API error key) of what went wrong. */
export type PushActionResult = { readonly ok: true } | { readonly ok: false; readonly error: string };

const failed = (error: string): PushActionResult => ({ ok: false, error });
const OK: PushActionResult = { ok: true };

/** The writer's devices with the writing reminder on, from the API (one cache for the email's section and the devices'). */
export function usePushDeviceList() {
  const service = useAuthenticatedService(createPushDevicesService);
  return useQuery({
    queryKey: PUSH_DEVICES_QUERY_KEY,
    queryFn: async () => {
      const { data, error } = await service.list();
      // An answer without its list (an older API, a proxy's page) is a failed load, not an empty one
      if (!data || !Array.isArray(data.devices)) throw new Error(error ?? 'writingReminderPushLoadFailed');
      return data;
    },
  });
}

/**
 * The writer's devices with the writing reminder on, and this browser among them: turning the reminder on here
 * (asking for notification permission only then, subscribing through the service worker and saving the
 * subscription, after saving the reminder's schedule if it never was), off here, and removing any device.
 */
export function usePushDevices() {
  const service = useAuthenticatedService(createPushDevicesService);
  const queryClient = useQueryClient();
  const reminder = useOptInEmail(WRITING_REMINDER_EMAIL_QUERY_KEY, createWritingReminderEmailService, 'writingReminderEmailLoadFailed');
  const [support, setSupport] = useState<PushSupport>({ state: 'checking' });
  const [thisEndpointHash, setThisEndpointHash] = useState<string | null>(null);

  const devices = usePushDeviceList();

  useEffect(() => {
    let active = true;
    void (async () => {
      const registration = await pushRegistration();
      const subscription = await registration?.pushManager.getSubscription().catch(() => null);
      const hash = subscription ? await hashEndpoint(subscription.endpoint) : null;
      if (!active) return;
      setSupport(registration ? { state: 'supported', registration } : { state: 'unsupported' });
      setThisEndpointHash(hash);
    })();
    return () => {
      active = false;
    };
  }, []);

  const store = useCallback((data: PushDevices) => queryClient.setQueryData(PUSH_DEVICES_QUERY_KEY, data), [queryClient]);
  const thisDevice = devices.data?.devices.find((device) => device.endpointHash === thisEndpointHash) ?? null;

  /** The schedule the devices follow is the writing reminder's: saved once, with this browser's zone, before the first device. */
  const ensureSchedule = useCallback(async (): Promise<string | null> => {
    const setting = reminder.setting.data;
    if (!setting) return 'writingReminderEmailLoadFailed';
    if (setting.timeZone !== null) return null;
    const saved = await reminder.save({ enabled: setting.enabled, deliveryHour: setting.deliveryHour, timeZone: browserTimeZone(), diaryId: setting.diaryId });
    return saved.data ? null : saved.error ?? 'writingReminderEmailSaveFailed';
  }, [reminder]);

  const turnOn = useCallback(async (): Promise<PushActionResult> => {
    const publicKey = devices.data?.publicKey;
    if (support.state !== 'supported' || !publicKey) return failed('writingReminderPushFailed');
    const scheduleError = await ensureSchedule();
    if (scheduleError) return failed(scheduleError);
    if ((await Notification.requestPermission()) !== 'granted') return failed('writingReminderPushBlocked');

    let subscription: PushSubscription;
    try {
      subscription = await subscribeThisDevice(support.registration, publicKey);
    } catch {
      return failed('writingReminderPushFailed');
    }
    const payload = subscriptionPayload(subscription);
    const result = payload ? await service.add(payload) : { data: undefined, error: 'writingReminderPushFailed' };
    if (!result.data) {
      // The server refused it: this browser keeps no subscription it would not remind
      await subscription.unsubscribe().catch(() => false);
      return failed(result.error ?? 'writingReminderPushFailed');
    }
    store(result.data);
    setThisEndpointHash(await hashEndpoint(subscription.endpoint));
    return OK;
  }, [devices.data?.publicKey, ensureSchedule, service, store, support]);

  const remove = useCallback(async (id: number): Promise<PushActionResult> => {
    const result = await service.remove(id);
    if (!result.data) {
      void devices.refetch();
      return failed(result.error ?? 'writingReminderPushRemoveFailed');
    }
    store(result.data);
    return OK;
  }, [devices, service, store]);

  const turnOff = useCallback(async (): Promise<PushActionResult> => {
    if (!thisDevice) return OK;
    const removed = await remove(thisDevice.id);
    if (!removed.ok) return removed;
    if (support.state === 'supported') {
      const subscription = await support.registration.pushManager.getSubscription().catch(() => null);
      await subscription?.unsubscribe().catch(() => false);
    }
    setThisEndpointHash(null);
    return OK;
  }, [remove, support, thisDevice]);

  return { devices, support, thisDevice, turnOn, turnOff, remove };
}
