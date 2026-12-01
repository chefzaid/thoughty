import { requestJson, type AuthFetchFunction, type ServiceResult } from './base';
import type { components } from '../../generated/openapi';

export type PushDevices = components['schemas']['PushDevicesDto'];
export type PushDevice = components['schemas']['PushDeviceDto'];
/** A browser's push subscription as the API keeps it: its endpoint and keys. */
export type PushSubscriptionPayload = components['schemas']['PushSubscriptionDto'];

/**
 * The writer's devices with the writing reminder on (`/api/push-subscriptions`). Errors are translation
 * keys, or the API's coded reason.
 */
export const createPushDevicesService = (authFetch: AuthFetchFunction) => ({
  list(): Promise<ServiceResult<PushDevices>> {
    return requestJson(authFetch('/api/push-subscriptions'), 'writingReminderPushLoadFailed');
  },

  add(subscription: PushSubscriptionPayload): Promise<ServiceResult<PushDevices>> {
    return requestJson(
      authFetch('/api/push-subscriptions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(subscription) }),
      'writingReminderPushFailed',
    );
  },

  remove(id: number): Promise<ServiceResult<PushDevices>> {
    return requestJson(authFetch(`/api/push-subscriptions/${id}`, { method: 'DELETE' }), 'writingReminderPushRemoveFailed');
  },
});

export type PushDevicesService = ReturnType<typeof createPushDevicesService>;
