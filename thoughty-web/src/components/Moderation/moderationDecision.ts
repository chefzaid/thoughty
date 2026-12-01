import type { ModerationDecision } from '../../services/api';
import type { ReportReason } from './reportReasons';

export type HideChoice = '' | 'hidden' | 'removed';

export interface DecisionDraft {
    readonly outcome: 'uphold' | 'dismiss';
    readonly reason: ReportReason;
    readonly askPrivate: boolean;
    readonly privateBy: string;
    readonly hide: HideChoice;
    readonly suspend: boolean;
    readonly suspendUntil: string;
    readonly ban: boolean;
    /** Remove the AI chat shared under the entry (offered when a report is about it and it is still shared). */
    readonly removeAiChat: boolean;
}

/** The end of a day the admin picked (`YYYY-MM-DD`, their own time), as the API takes it. */
export function endOfDay(day: string): string {
    return new Date(`${day}T23:59:59`).toISOString();
}

/** Today as a date field reads it, the earliest an admin may pick. */
export function today(): string {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

/**
 * What the draft sends, or the translation key of what is missing: an uphold needs an action, a date for each
 * action that takes one, and a suspension or a ban, not both; a dismissal sends no action.
 */
export function buildDecision(draft: DecisionDraft): ModerationDecision | string {
    if (draft.outcome === 'dismiss') return { outcome: 'dismiss' };
    if (!draft.askPrivate && !draft.hide && !draft.suspend && !draft.ban && !draft.removeAiChat) return 'moderationPickAction';
    if ((draft.askPrivate && !draft.privateBy) || (draft.suspend && !draft.suspendUntil)) return 'moderationPickDate';
    if (draft.suspend && draft.ban) return 'moderationSuspendOrBan';
    return {
        outcome: 'uphold',
        reason: draft.reason,
        ...(draft.askPrivate ? { privateBy: endOfDay(draft.privateBy) } : {}),
        ...(draft.hide ? { hide: draft.hide } : {}),
        ...(draft.suspend ? { suspendUntil: endOfDay(draft.suspendUntil) } : {}),
        ...(draft.ban ? { ban: true } : {}),
        ...(draft.removeAiChat ? { removeAiChat: true } : {}),
    };
}
