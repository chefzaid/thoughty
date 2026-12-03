import type { components } from "../../src/generated/openapi";
import { fulfillApiError, fulfillJson, type RouteContext } from "./mockApp.route-utils";

type Schemas = components["schemas"];
type Announcement = Omit<Schemas["AnnouncementDto"], "dismissed">;
type AdminLimit = Schemas["AdminLimitDto"];
type LimitKey = AdminLimit["key"];
type PublishAnnouncement = Schemas["PublishAnnouncementDto"];
type SetMaintenance = Schemas["SetMaintenanceDto"];

/** The limits, defaults and bounds the API's `APP_LIMITS` (thoughty-server, `common/app-settings/app-limits.ts`) has. */
const LIMITS: readonly Omit<AdminLimit, "value" | "overridden" | "updatedAt" | "updatedBy">[] = [
  { key: "uploadFileMb", unit: "megabytes", default: 5, min: 1, max: 10 },
  { key: "uploadVideoMb", unit: "megabytes", default: 50, min: 5, max: 50 },
  { key: "importArchiveMb", unit: "megabytes", default: 50, min: 5, max: 50 },
  { key: "pushDevices", unit: "count", default: 10, min: 1, max: 20 },
  { key: "groupMembers", unit: "count", default: 20, min: 3, max: 50 },
  { key: "sharedDiaryMembers", unit: "count", default: 20, min: 2, max: 50 },
  { key: "diaryInvitesPerHour", unit: "perHour", default: 20, min: 1, max: 100 },
  { key: "messageRequestsPerHour", unit: "perHour", default: 10, min: 1, max: 50 },
];

/**
 * The write routes that work during read-only maintenance, as the API's `MAINTENANCE_EXEMPT_OPERATIONS`
 * (thoughty-server, `common/app-settings/maintenance-exemptions.ts`) lists them.
 */
const EXEMPT_WRITES = [
  /^\/api\/auth\/(login|oauth|refresh|logout|two-factor\/verify|two-factor\/resend)$/,
  /^\/api\/content-lock\/unlock$/,
  /^\/api\/books\/export$/,
  /^\/api\/contact$/,
  /^\/api\/admin\/settings\//,
];

export interface MockAppSettingsOptions {
  /** The announcement an admin published; none by default. */
  announcement?: Partial<Announcement> & Pick<Announcement, "en">;
  /** The signed-in writer dismissed the announcement published. */
  dismissed?: boolean;
  /** Read-only maintenance is on, with this message (null for the app's own words); off by default. */
  maintenance?: { message: string | null };
  /** Limits an admin set; every other one at its default. */
  limits?: Partial<Record<LimitKey, number>>;
}

/** The deployment's app-wide settings, and every change an admin made to them, in order. */
export interface MockAppSettingsState {
  announcement: Announcement | null;
  dismissedId: string | null;
  maintenance: Schemas["AdminMaintenanceDto"];
  limits: AdminLimit[];
  changes: { action: string; note: string | null }[];
}

let publications = 0;
const newId = () => `00000000-0000-4000-8000-${String((publications += 1)).padStart(12, "0")}`;

export function createMockAppSettingsState(options: MockAppSettingsOptions = {}): MockAppSettingsState {
  const announcement = options.announcement
    ? { id: newId(), fr: "", es: "", severity: "info" as const, endsAt: null, publishedAt: "2026-12-01T09:00:00.000Z", ...options.announcement }
    : null;
  return {
    announcement,
    dismissedId: options.dismissed && announcement ? announcement.id : null,
    maintenance: options.maintenance
      ? { readOnly: true, message: options.maintenance.message, since: "2026-12-01T09:00:00.000Z", updatedBy: "owner" }
      : { readOnly: false, message: null, since: null, updatedBy: null },
    limits: LIMITS.map((limit) => {
      const set = options.limits?.[limit.key];
      return set === undefined
        ? { ...limit, value: limit.default, overridden: false, updatedAt: null, updatedBy: null }
        : { ...limit, value: set, overridden: true, updatedAt: "2026-12-01T09:00:00.000Z", updatedBy: "owner" };
    }),
    changes: [],
  };
}

/** A limit in effect, as the API's `AppSettingsService.limit` reads it. */
export function mockLimit(state: RouteContext["state"], key: LimitKey): number {
  return state.moderation.appSettings.limits.find((limit) => limit.key === key)?.value ?? 0;
}

const limitValues = (settings: MockAppSettingsState) =>
  Object.fromEntries(settings.limits.map((limit) => [limit.key, limit.value])) as Schemas["AppLimitsDto"];

/**
 * While read-only maintenance is on, every write but the exempt ones is refused, as the API's `MaintenanceGuard`
 * refuses it: `503 MAINTENANCE_READ_ONLY` with the admin's message.
 */
export async function refuseDuringMaintenance({ route, request, pathname, state }: RouteContext): Promise<boolean> {
  const { maintenance } = state.moderation.appSettings;
  if (!maintenance.readOnly || ["GET", "HEAD"].includes(request.method())) return false;
  if (EXEMPT_WRITES.some((exempt) => exempt.test(pathname))) return false;
  await fulfillApiError(route, 503, "MAINTENANCE_READ_ONLY", maintenance.message ?? "Thoughty is read-only for maintenance right now; try again later");
  return true;
}

/** `GET /api/app-status` and `PUT /api/app-status/announcement/dismissal`, for the signed-in writer. */
export async function handleAppStatusRoutes({ route, request, pathname, state }: RouteContext): Promise<boolean> {
  const settings = state.moderation.appSettings;
  const showing = settings.announcement && (!settings.announcement.endsAt || Date.parse(settings.announcement.endsAt) > Date.now())
    ? settings.announcement
    : null;
  if (pathname === "/api/app-status" && request.method() === "GET") {
    const { readOnly, message, since } = settings.maintenance;
    await fulfillJson(route, {
      announcement: showing && { ...showing, dismissed: settings.dismissedId === showing.id },
      maintenance: { readOnly, message, since },
      limits: limitValues(settings),
    });
    return true;
  }
  if (pathname !== "/api/app-status/announcement/dismissal" || request.method() !== "PUT") return false;
  const { id } = request.postDataJSON() as { id: string };
  if (showing?.id !== id) {
    await fulfillApiError(route, 404, "ANNOUNCEMENT_NOT_FOUND", "This announcement is no longer published");
  } else {
    settings.dismissedId = id;
    await fulfillJson(route, { id, dismissed: true });
  }
  return true;
}

/** Answers every setting as the admin sees it, after a change logged with its note. */
async function answer({ route, state }: RouteContext, action: string, note?: string | null): Promise<void> {
  const settings = state.moderation.appSettings;
  if (action) settings.changes.push({ action, note: note?.trim() || null });
  const announcement = settings.announcement && {
    ...settings.announcement,
    showing: !settings.announcement.endsAt || Date.parse(settings.announcement.endsAt) > Date.now(),
    updatedBy: state.user.username,
  };
  await fulfillJson(route, { announcement, maintenance: settings.maintenance, limits: settings.limits, cacheSeconds: 30 });
}

async function handleLimitRoute(context: RouteContext, key: string, reset: boolean): Promise<void> {
  const { route, request, state } = context;
  const settings = state.moderation.appSettings;
  const limit = settings.limits.find((candidate) => candidate.key === key);
  const body = request.postDataJSON() as { value?: number; note?: string };
  if (!limit) {
    await fulfillApiError(route, 400, "VALIDATION_FAILED", "key must be one of the limits");
  } else if (reset && !limit.overridden) {
    await fulfillApiError(route, 409, "ADMIN_LIMIT_NOT_OVERRIDDEN", "This limit is already at its default");
  } else if (!reset && (!Number.isInteger(body.value) || (body.value ?? 0) < limit.min || (body.value ?? 0) > limit.max)) {
    await fulfillApiError(route, 400, "ADMIN_LIMIT_OUT_OF_RANGE", `${key} must be a whole number from ${limit.min} to ${limit.max}`);
  } else {
    const changed: AdminLimit = reset
      ? { ...limit, value: limit.default, overridden: false, updatedAt: null, updatedBy: null }
      : { ...limit, value: body.value ?? limit.value, overridden: true, updatedAt: new Date().toISOString(), updatedBy: state.user.username };
    settings.limits = settings.limits.map((candidate) => (candidate === limit ? changed : candidate));
    await answer(context, reset ? "limit_reset" : "limit_set", body.note);
  }
}

/** Admin › App settings (`/api/admin/settings/...`), for an admin: the caller answers `403 ADMIN_ONLY` to anyone else. */
export async function handleAdminSettingsRoutes(context: RouteContext): Promise<boolean> {
  const { route, request, pathname, state } = context;
  const settings = state.moderation.appSettings;
  const method = request.method();
  if (pathname === "/api/admin/settings" && method === "GET") {
    await answer(context, "");
  } else if (pathname === "/api/admin/settings/announcement" && method === "PUT") {
    const body = request.postDataJSON() as PublishAnnouncement;
    if (!body.en?.trim() && !body.fr?.trim() && !body.es?.trim()) {
      await fulfillApiError(route, 400, "VALIDATION_FAILED", "Write the announcement in English, French or Spanish, or in several");
      return true;
    }
    settings.announcement = { id: newId(), en: body.en.trim(), fr: body.fr.trim(), es: (body.es ?? "").trim(), severity: body.severity ?? "info", endsAt: body.endsAt ?? null, publishedAt: new Date().toISOString() };
    await answer(context, "banner_publish", body.note);
  } else if (pathname === "/api/admin/settings/announcement/unpublish" && method === "POST") {
    if (!settings.announcement) {
      await fulfillApiError(route, 409, "ADMIN_ANNOUNCEMENT_NONE", "No announcement is published");
      return true;
    }
    settings.announcement = null;
    await answer(context, "banner_unpublish", (request.postDataJSON() as { note?: string }).note);
  } else if (pathname === "/api/admin/settings/maintenance" && method === "PUT") {
    const body = request.postDataJSON() as SetMaintenance;
    if (!body.readOnly && !settings.maintenance.readOnly) {
      await fulfillApiError(route, 409, "ADMIN_MAINTENANCE_UNCHANGED", "Read-only maintenance is already off");
      return true;
    }
    settings.maintenance = body.readOnly
      ? { readOnly: true, message: body.message?.trim() || null, since: settings.maintenance.since ?? new Date().toISOString(), updatedBy: state.user.username }
      : { readOnly: false, message: null, since: null, updatedBy: null };
    await answer(context, body.readOnly ? "maintenance_on" : "maintenance_off", body.note);
  } else {
    const limit = /^\/api\/admin\/settings\/limits\/([A-Za-z]+)(\/reset)?$/.exec(pathname);
    if (!limit || method !== (limit[2] ? "POST" : "PUT")) return false;
    await handleLimitRoute(context, limit[1], Boolean(limit[2]));
  }
  return true;
}
