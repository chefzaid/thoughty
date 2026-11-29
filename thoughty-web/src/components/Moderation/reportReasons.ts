import type { components } from '../../generated/openapi';

export type ReportReason = components['schemas']['ReportEntryDto']['reason'];

/** Why a reader reports an entry, in the order the report dialog offers them, with the label of each. */
export const REPORT_REASON_LABELS: Readonly<Record<ReportReason, string>> = {
    violence: 'reportReasonViolence',
    hate: 'reportReasonHate',
    harassment: 'reportReasonHarassment',
    self_harm: 'reportReasonSelfHarm',
    sexual: 'reportReasonSexual',
    spam: 'reportReasonSpam',
    other: 'reportReasonOther',
};

export const REPORT_REASONS = Object.keys(REPORT_REASON_LABELS) as ReportReason[];
