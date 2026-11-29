import type { components } from "../../src/generated/openapi";
import { fulfillApiError, fulfillJson, type RouteContext } from "./mockApp.route-utils";
import { authorId, feedEligibleEntries } from "./mockApp.social-shared";

type ModerationCase = components["schemas"]["ModerationCaseDto"];
type ReportEntry = components["schemas"]["ReportEntryDto"];
type ModerationDecision = components["schemas"]["ModerationDecisionDto"];

export interface MockModerationOptions {
  /** The signed-in writer may open the moderation page (`GET /api/auth/me` says `isAdmin`); not by default. */
  isAdmin?: boolean;
  /** The open cases the admin's queue lists, most severe first. */
  cases?: ModerationCase[];
}

/** Reports sent from the feed, the admin's queue, and the decisions taken on it. */
export interface MockModerationState {
  isAdmin: boolean;
  cases: ModerationCase[];
  reports: (ReportEntry & { entryId: number })[];
  decisions: (ModerationDecision & { entryId: number })[];
}

export function createMockModerationState(options: MockModerationOptions = {}): MockModerationState {
  return { isAdmin: options.isAdmin ?? false, cases: options.cases ?? [], reports: [], decisions: [] };
}

/** The checks `ModerationDecisionDto` and `planActions` make, with the code the API answers. */
function refusal(decision: ModerationDecision): { code: string; message: string } | null {
  const actions = [decision.privateBy, decision.hide, decision.suspendUntil, decision.ban || undefined].filter(Boolean);
  if ((decision.outcome === "dismiss") !== (actions.length === 0) || (decision.suspendUntil && decision.ban)) {
    return { code: "MODERATION_ACTION_REQUIRED", message: "Choose at least one action to uphold the reports, and none to dismiss them" };
  }
  const dates = [decision.privateBy, decision.suspendUntil].filter((date): date is string => Boolean(date));
  return dates.some((date) => !(new Date(date).getTime() > Date.now()))
    ? { code: "MODERATION_DATE_IN_PAST", message: "Choose a date in the future" }
    : null;
}

/**
 * `POST /api/entries/:id/report` for an entry the feed shows the reader (not their own, once), and the admin's
 * `GET /api/admin/moderation/reports` and decisions, which answer `403 ADMIN_ONLY` to anyone else.
 */
export async function handleModerationRoutes({ route, request, pathname, state }: RouteContext): Promise<boolean> {
  const report = /^\/api\/entries\/(\d+)\/report$/.exec(pathname);
  if (report && request.method() === "POST") {
    const entryId = Number(report[1]);
    const entry = feedEligibleEntries(state).find((candidate) => candidate.id === entryId);
    const body = request.postDataJSON() as ReportEntry;
    if (!entry) {
      await fulfillApiError(route, 404, "ENTRY_NOT_FOUND", "Entry not found");
    } else if (authorId(entry, state) === state.user.id) {
      await fulfillApiError(route, 400, "REPORT_OWN_ENTRY", "You cannot report your own entry");
    } else if (state.moderation.reports.some((sent) => sent.entryId === entryId)) {
      await fulfillApiError(route, 409, "REPORT_ALREADY_SENT", "You already reported this entry");
    } else {
      state.moderation.reports.push({ entryId, ...body });
      await fulfillJson(route, { entryId, reason: body.reason, reportedAt: new Date().toISOString() }, { status: 201 });
    }
    return true;
  }

  if (!pathname.startsWith("/api/admin/moderation/")) return false;
  if (!state.moderation.isAdmin) {
    await fulfillApiError(route, 403, "ADMIN_ONLY", "Only an admin can do this");
    return true;
  }
  if (pathname === "/api/admin/moderation/reports" && request.method() === "GET") {
    await fulfillJson(route, { cases: state.moderation.cases });
    return true;
  }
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
        ];
    await fulfillJson(route, { entryId, outcome: body.outcome, resolvedReports: decided.reporterCount, actions });
  }
  return true;
}
