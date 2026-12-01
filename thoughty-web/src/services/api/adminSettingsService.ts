import { requestJson, type AuthFetchFunction, type ServiceResult } from './base';
import type { components } from '../../generated/openapi';

type Schemas = components['schemas'];
export type AdminSettings = Schemas['AdminSettingsResponseDto'];
export type AdminLimit = Schemas['AdminLimitDto'];
export type AdminLimitKey = AdminLimit['key'];
export type AnnouncementSeverity = Schemas['AdminAnnouncementDto']['severity'];
export type PublishAnnouncementInput = Schemas['PublishAnnouncementDto'];

const JSON_HEADERS = { 'Content-Type': 'application/json' };
const noteOf = (note: string) => (note.trim() ? { note: note.trim() } : {});

/**
 * Admin › App settings: the announcement, read-only maintenance and the limits (the API answers `403 ADMIN_ONLY` to
 * anyone but an admin). Each change answers every setting as it now is. Errors are translation keys.
 */
export const createAdminSettingsService = (authFetch: AuthFetchFunction) => ({
  get(): Promise<ServiceResult<AdminSettings>> {
    return requestJson(authFetch('/api/admin/settings'), 'adminSettingsLoadError');
  },

  publishAnnouncement(input: PublishAnnouncementInput): Promise<ServiceResult<AdminSettings>> {
    return requestJson(
      authFetch('/api/admin/settings/announcement', { method: 'PUT', headers: JSON_HEADERS, body: JSON.stringify(input) }),
      'adminSettingsSaveError',
    );
  },

  unpublishAnnouncement(note: string): Promise<ServiceResult<AdminSettings>> {
    return requestJson(
      authFetch('/api/admin/settings/announcement/unpublish', { method: 'POST', headers: JSON_HEADERS, body: JSON.stringify(noteOf(note)) }),
      'adminSettingsSaveError',
    );
  },

  setMaintenance(readOnly: boolean, message: string, note: string): Promise<ServiceResult<AdminSettings>> {
    const body = { readOnly, ...(readOnly && message.trim() ? { message: message.trim() } : {}), ...noteOf(note) };
    return requestJson(
      authFetch('/api/admin/settings/maintenance', { method: 'PUT', headers: JSON_HEADERS, body: JSON.stringify(body) }),
      'adminSettingsSaveError',
    );
  },

  setLimit(key: AdminLimitKey, value: number, note: string): Promise<ServiceResult<AdminSettings>> {
    return requestJson(
      authFetch(`/api/admin/settings/limits/${key}`, { method: 'PUT', headers: JSON_HEADERS, body: JSON.stringify({ value, ...noteOf(note) }) }),
      'adminSettingsSaveError',
    );
  },

  resetLimit(key: AdminLimitKey, note: string): Promise<ServiceResult<AdminSettings>> {
    return requestJson(
      authFetch(`/api/admin/settings/limits/${key}/reset`, { method: 'POST', headers: JSON_HEADERS, body: JSON.stringify(noteOf(note)) }),
      'adminSettingsSaveError',
    );
  },
});

export type AdminSettingsService = ReturnType<typeof createAdminSettingsService>;
