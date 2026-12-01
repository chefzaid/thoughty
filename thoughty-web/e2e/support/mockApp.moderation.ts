import type { components } from "../../src/generated/openapi";
import { fulfillApiError, fulfillJson, type RouteContext } from "./mockApp.route-utils";
import { authorId, feedEligibleEntries } from "./mockApp.social-shared";
import { createMockAdminAiState, handleAdminAiRoutes, type MockAdminAiOptions, type MockAdminAiState } from "./mockApp.admin";
import { createMockAppSettingsState, handleAdminSettingsRoutes, type MockAppSettingsOptions, type MockAppSettingsState } from "./mockApp.app-settings";
import { sharedAiChats } from "./mockApp.routes.shared-ai-chats";

type ModerationCase = components["schemas"]["ModerationCaseDto"];
type ReportEntry = components["schemas"]["ReportEntryDto"];
type ModerationDecision = components["schemas"]["ModerationDecisionDto"];
type RestrictedWriter = components["schemas"]["RestrictedWriterDto"];
type LiftRestriction = components["schemas"]["LiftRestrictionDto"];

export interface MockModerationOptions {
  /** The signed-in writer may open the moderation page (`GET /api/auth/me` says `isAdmin`); not by default. */
  isAdmin?: boolean;
  /** The open cases the admin's queue lists, most severe first. */
  cases?: ModerationCase[];
  /** The writers suspended or banned from sharing now. */
  restrictedWriters?: RestrictedWriter[];
  /** The Admin area's AI pages, and whether an admin turned AI off for the signed-in writer. */
  ai?: MockAdminAiOptions;
  /** The app-wide settings an admin changes (announcement, read-only maintenance, limits), which every writer reads. */
  appSettings?: MockAppSettingsOptions;
}

/** Reports sent from the feed, the admin's queue, and the decisions taken on it. */
export interface MockModerationState {
  isAdmin: boolean;
  cases: ModerationCase[];
  reports: (ReportEntry & { entryId: number; subject?: "aiChat" })[];
  decisions: (ModerationDecision & { entryId: number })[];
  restrictedWriters: RestrictedWriter[];
  lifts: (LiftRestriction & { writerId: number })[];
  ai: MockAdminAiState;
  appSettings: MockAppSettingsState;
}

export function createMockModerationState(options: MockModerationOptions = {}): MockModerationState {
  return {
    isAdmin: options.isAdmin ?? false,
    cases: options.cases ?? [],
    reports: [],
    decisions: [],
    restrictedWriters: options.restrictedWriters ?? [],
    lifts: [],
    ai: createMockAdminAiState(options.ai),
    appSettings: createMockAppSettingsState(options.appSettings),
  };
}

/** The checks `ModerationDecisionDto` and `planActions` make, with the code the API answers. */
function refusal(decision: ModerationDecision): { code: string; message: string } | null {
  const actions = [decision.privateBy, decision.hide, decision.suspendUntil, decision.ban || undefined, decision.removeAiChat || undefined].filter(Boolean);
  if ((decision.outcome === "dismiss") !== (actions.length === 0) || (decision.suspendUntil && decision.ban)) {
    return { code: "MODERATION_ACTION_REQUIRED", message: "Choose at least one action to uphold the reports, and none to dismiss them" };
  }
  const dates = [decision.privateBy, decision.suspendUntil].filter((date): date is string => Boolean(date));
  return dates.some((date) => !(new Date(date).getTime() > Date.now()))
    ? { code: "MODERATION_DATE_IN_PAST", message: "Choose a date in the future" }
    : null;
}

/**
 * `GET /api/admin/moderation/restricted-writers` and `POST /api/admin/moderation/writers/:id/lift`: a note is required
 * (trimmed, at most 500 characters), a writer not listed may share already (`409`), and a lifted one leaves the list.
 */
async function handleRestrictedWriterRoutes({ route, request, pathname, state }: RouteContext): Promise<boolean> {
  if (pathname === "/api/admin/moderation/restricted-writers" && request.method() === "GET") {
    await fulfillJson(route, { writers: state.moderation.restrictedWriters });
    return true;
  }
  const lift = /^\/api\/admin\/moderation\/writers\/(\d+)\/lift$/.exec(pathname);
  if (!lift || request.method() !== "POST") return false;
  const writerId = Number(lift[1]);
  const note = ((request.postDataJSON() as Partial<LiftRestriction>).note ?? "").trim();
  const writer = state.moderation.restrictedWriters.find((candidate) => candidate.id === writerId);
  if (!note || note.length > 500) {
    await fulfillApiError(route, 400, "VALIDATION_FAILED", "note should not be empty");
  } else if (!writer) {
    await fulfillApiError(route, 409, "MODERATION_NOTHING_TO_LIFT", "This writer is neither suspended nor banned from sharing");
  } else {
    state.moderation.restrictedWriters = state.moderation.restrictedWriters.filter((candidate) => candidate !== writer);
    state.moderation.lifts.push({ writerId, note });
    const lifted = [...(writer.sharingSuspendedUntil ? ["suspension"] : []), ...(writer.sharingBannedAt ? ["ban"] : [])];
    await fulfillJson(route, { writerId, lifted, liftedAt: new Date().toISOString() });
  }
  return true;
}

/**
 * `POST /api/entries/:id/report` for an entry the feed shows the reader (not their own, once), the same for the AI chat
 * shared under it (`/ai-chat/report`, once more, while it is shared), and the Admin area:
 * the moderation queue, decisions and restricted writers, and the AI pages (`mockApp.admin.ts`), which answer `403
 * ADMIN_ONLY` to anyone else.
 */
export async function handleModerationRoutes(context: RouteContext): Promise<boolean> {
  const { route, request, pathname, state } = context;
  const report = /^\/api\/entries\/(\d+)\/(ai-chat\/)?report$/.exec(pathname);
  if (report && request.method() === "POST") {
    const entryId = Number(report[1]);
    const subject = report[2] ? "aiChat" as const : undefined;
    const entry = feedEligibleEntries(state).find((candidate) => candidate.id === entryId);
    const body = request.postDataJSON() as ReportEntry;
    if (!entry) {
      await fulfillApiError(route, 404, "ENTRY_NOT_FOUND", "Entry not found");
    } else if (subject && !sharedAiChats(state).has(entryId)) {
      await fulfillApiError(route, 404, "AI_CHAT_NOT_SHARED", "This AI chat is not shared");
    } else if (authorId(entry, state) === state.user.id) {
      await fulfillApiError(route, 400, "REPORT_OWN_ENTRY", "You cannot report your own entry");
    } else if (state.moderation.reports.some((sent) => sent.entryId === entryId && sent.subject === subject)) {
      await fulfillApiError(route, 409, "REPORT_ALREADY_SENT", "You already reported this entry");
    } else {
      state.moderation.reports.push({ entryId, ...body, ...(subject ? { subject } : {}) });
      await fulfillJson(route, { entryId, reason: body.reason, reportedAt: new Date().toISOString() }, { status: 201 });
    }
    return true;
  }

  // The writer's own AI requests, refused while an admin turned AI off for them
  if (pathname.startsWith("/api/ai/")) return handleAdminAiRoutes(context);
  if (!pathname.startsWith("/api/admin/")) return false;
  if (!state.moderation.isAdmin) {
    await fulfillApiError(route, 403, "ADMIN_ONLY", "Only an admin can do this");
    return true;
  }
  if (await handleAdminAiRoutes(context) || await handleAdminSettingsRoutes(context)) return true;
  if (pathname === "/api/admin/moderation/reports" && request.method() === "GET") {
    await fulfillJson(route, { cases: state.moderation.cases });
    return true;
  }
  if (await handleRestrictedWriterRoutes(context)) return true;
  const decision = /^\/api\/admin\/moderation\/entries\/(\d+)\/decision$/.exec(pathname);
  if (!decision || request.method() !== "POST") return false;
  const entryId = Number(decision[1]);
  const body = request.postDataJSON() as ModerationDecision;
  const decided = state.moderation.cases.find((candidate) => candidate.entry.id === entryId);
  const refused = refusal(body);
  if (!decided) {
    await fulfillApiError(route, 404, "MODERATION_CASE_NOT_FOUND", "This entry has no open report");
  } else if (refused) {
    await fulfillApiError(route, 400, refused.code, refused.message);
  } else {
    state.moderation.cases = state.moderation.cases.filter((candidate) => candidate !== decided);
    state.moderation.decisions.push({ entryId, ...body });
    const actions = body.outcome === "dismiss"
      ? ["dismiss"]
      : [
          ...(body.privateBy ? ["request_private"] : []),
          ...(body.hide ? [body.hide === "removed" ? "remove_entry" : "hide_entry"] : []),
          ...(body.suspendUntil ? ["suspend"] : []),
          ...(body.ban ? ["ban"] : []),
          ...(body.removeAiChat ? ["remove_ai_chat"] : []),
        ];
    if (body.removeAiChat) sharedAiChats(state).delete(entryId);
    await fulfillJson(route, { entryId, outcome: body.outcome, resolvedReports: decided.reporterCount, actions });
  }
  return true;
}
