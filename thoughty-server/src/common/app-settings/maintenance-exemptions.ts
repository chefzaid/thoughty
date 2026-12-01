/**
 * The write routes that keep working while read-only maintenance is on, each carrying `@AllowDuringMaintenance()`
 * (`maintenance-exemptions.spec.ts` checks that this list and the decorated routes agree, and docs/operations.md
 * repeats it). Every `GET` keeps working too, health checks, metrics and the real-time socket included; every other
 * `POST`, `PUT`, `PATCH` and `DELETE` answers `503 MAINTENANCE_READ_ONLY`.
 */
export const MAINTENANCE_EXEMPT_OPERATIONS = [
  // Signing in (with Google too, and the second step's code), out, and keeping a session alive
  'POST /api/auth/login',
  'POST /api/auth/two-factor/verify',
  'POST /api/auth/two-factor/resend',
  'POST /api/auth/oauth',
  'POST /api/auth/refresh',
  'POST /api/auth/logout',
  // Reading locked diaries and entries needs an unlock, and locking again ends it
  'POST /api/content-lock/unlock',
  'DELETE /api/content-lock/unlock',
  // Downloading a book with a cover of one's own: a read sent as a form, nothing stored
  'POST /api/books/export',
  // The Contact page only sends an email, nothing stored
  'POST /api/contact',
  // The admin's app-wide settings, so an admin can tell writers what is going on and turn maintenance off
  'PUT /api/admin/settings/announcement',
  'POST /api/admin/settings/announcement/unpublish',
  'PUT /api/admin/settings/maintenance',
  'PUT /api/admin/settings/limits/{key}',
  'POST /api/admin/settings/limits/{key}/reset',
] as const;
