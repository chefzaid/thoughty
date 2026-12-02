import { useSyncExternalStore } from 'react';

import type { components } from '../generated/openapi';

export type AppLimits = components['schemas']['AppLimitsDto'];

/**
 * The API's limits before it said the ones in effect (`GET /api/app-status`): its defaults, which an admin may change
 * in Admin › App settings. The app reads the limits in effect from here wherever it checks or shows one.
 */
export const DEFAULT_APP_LIMITS: AppLimits = {
  uploadFileMb: 5,
  uploadVideoMb: 50,
  importArchiveMb: 50,
  pushDevices: 10,
  groupMembers: 20,
  sharedDiaryMembers: 20,
  diaryInvitesPerHour: 20,
  messageRequestsPerHour: 10,
};

let current: AppLimits = DEFAULT_APP_LIMITS;
const listeners = new Set<() => void>();

/** The limits in effect as the app last heard them. */
export function currentAppLimits(): AppLimits {
  return current;
}

/** Keeps the limits the API said; a component showing one draws again. */
export function setAppLimits(limits: AppLimits): void {
  if (Object.keys(limits).every((key) => limits[key as keyof AppLimits] === current[key as keyof AppLimits])) return;
  current = limits;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** The limits in effect, drawn again when the API says new ones. */
export function useAppLimits(): AppLimits {
  return useSyncExternalStore(subscribe, currentAppLimits, currentAppLimits);
}
