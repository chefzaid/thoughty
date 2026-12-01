/** Fired when a request answers `503`: the app asks the API for its status again (read-only maintenance may be on). */
export const APP_STATUS_CHECK_EVENT = 'thoughty:app-status-check';

export function requestAppStatusCheck(): void {
  globalThis.dispatchEvent(new Event(APP_STATUS_CHECK_EVENT));
}
