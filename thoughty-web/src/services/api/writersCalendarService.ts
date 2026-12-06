import { requestJson, type AuthFetchFunction, type ServiceResult } from './base';
import type { components } from '../../generated/openapi';

/** The writer's time zone and week start: chosen in Profile, reported by the browser, and in use (ADR 0030). */
export type WritersCalendarSettings = components['schemas']['WritersCalendarDto'];
export type WritersCalendarChoice = components['schemas']['UpdateWritersCalendarDto'];
export type DeviceCalendar = components['schemas']['ReportDeviceCalendarDto'];

const JSON_HEADERS = { 'Content-Type': 'application/json' };

/** Reads and saves the writer's time zone and week start. Errors are translation keys, or the API's coded reason. */
export const createWritersCalendarService = (authFetch: AuthFetchFunction) => ({
  get(): Promise<ServiceResult<WritersCalendarSettings>> {
    return requestJson(authFetch('/api/config/calendar'), 'writersCalendarLoadFailed');
  },

  save(choice: WritersCalendarChoice): Promise<ServiceResult<WritersCalendarSettings>> {
    return requestJson(
      authFetch('/api/config/calendar', { method: 'PUT', headers: JSON_HEADERS, body: JSON.stringify(choice) }),
      'writersCalendarSaveFailed',
    );
  },

  reportDevice(device: DeviceCalendar): Promise<ServiceResult<WritersCalendarSettings>> {
    return requestJson(
      authFetch('/api/config/calendar/device', { method: 'PUT', headers: JSON_HEADERS, body: JSON.stringify(device) }),
      'writersCalendarSaveFailed',
    );
  },
});

export type WritersCalendarService = ReturnType<typeof createWritersCalendarService>;
