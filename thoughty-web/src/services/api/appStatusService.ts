import { requestJson, type AuthFetchFunction, type ServiceResult } from './base';
import type { components } from '../../generated/openapi';

type Schemas = components['schemas'];
export type AppStatus = Schemas['AppStatusDto'];
export type Announcement = Schemas['AnnouncementDto'];
export type AnnouncementDismissed = Schemas['AnnouncementDismissedDto'];

/** What the signed-in app reads of the deployment's app-wide settings: the announcement, maintenance, the limits. */
export const createAppStatusService = (authFetch: AuthFetchFunction) => ({
  status(): Promise<ServiceResult<AppStatus>> {
    return requestJson(authFetch('/api/app-status'), 'appStatusLoadError');
  },

  dismissAnnouncement(id: string): Promise<ServiceResult<AnnouncementDismissed>> {
    return requestJson(
      authFetch('/api/app-status/announcement/dismissal', { method: 'PUT', body: JSON.stringify({ id }) }),
      'announcementDismissError',
    );
  },
});

export type AppStatusService = ReturnType<typeof createAppStatusService>;
