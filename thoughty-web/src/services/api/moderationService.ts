import { requestJson, type AuthFetchFunction, type ServiceResult } from './base';
import type { components } from '../../generated/openapi';

export type ReportEntryRequest = components['schemas']['ReportEntryDto'];
export type EntryReport = components['schemas']['EntryReportResponseDto'];
export type ModerationCase = components['schemas']['ModerationCaseDto'];
export type ModerationCases = components['schemas']['ModerationCasesResponseDto'];
export type ModerationDecision = components['schemas']['ModerationDecisionDto'];
export type ModerationDecisionResult = components['schemas']['ModerationDecisionResponseDto'];

const JSON_HEADERS = { 'Content-Type': 'application/json' };

/**
 * Reporting an entry from the feed, and the admins' queue and decisions (the API answers `403 ADMIN_ONLY` to anyone
 * else). Errors are translation keys.
 */
export const createModerationService = (authFetch: AuthFetchFunction) => ({
  report(entryId: number, report: ReportEntryRequest): Promise<ServiceResult<EntryReport>> {
    return requestJson(
      authFetch(`/api/entries/${entryId}/report`, { method: 'POST', headers: JSON_HEADERS, body: JSON.stringify(report) }),
      'reportError',
    );
  },

  listCases(): Promise<ServiceResult<ModerationCases>> {
    return requestJson(authFetch('/api/admin/moderation/reports'), 'moderationLoadError');
  },

  decide(entryId: number, decision: ModerationDecision): Promise<ServiceResult<ModerationDecisionResult>> {
    return requestJson(
      authFetch(`/api/admin/moderation/entries/${entryId}/decision`, {
        method: 'POST',
        headers: JSON_HEADERS,
        body: JSON.stringify(decision),
      }),
      'moderationDecisionError',
    );
  },
});

export type ModerationService = ReturnType<typeof createModerationService>;
