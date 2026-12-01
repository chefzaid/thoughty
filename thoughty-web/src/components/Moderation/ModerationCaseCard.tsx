import type { ModerationCase, ModerationDecision } from '../../services/api';
import type { TranslationFunction } from '../../types';
import { pluralPhrase } from '../../utils/pluralPhrase';
import type { Language } from '../../utils/translations';
import EntryContentRenderer from '../EntryContentRenderer/EntryContentRenderer';
import { formatCardDate } from '../ShareImageCard/shareCardLayout';
import ModerationAiChat from './ModerationAiChat';
import ModerationDecisionForm from './ModerationDecisionForm';
import { REPORT_REASON_LABELS } from './reportReasons';

interface ModerationCaseCardProps {
    readonly entryCase: ModerationCase;
    readonly language: Language;
    readonly onDecide: (decision: ModerationDecision) => Promise<string | null>;
    readonly t: TranslationFunction;
}

/** The AI result of one report: its severity, or why it has none, and its rationale. */
function aiLabel(result: ModerationCase['aiResults'][number], t: TranslationFunction): string {
    if (result.status === 'checked' && result.severity) return t(`moderationSeverity_${result.severity}`);
    return t(`moderationAi_${result.status === 'pending' ? 'pending' : 'not_checked'}`);
}

/**
 * One reported entry for the admin: its text, its writer and whether they may share, the reasons given and by how
 * many readers, the AI pre-check of each report and the readers' notes (never who sent them), the AI chat shared
 * under it when a report is about it, and the decision.
 */
function ModerationCaseCard({ entryCase, language, onDecide, t }: ModerationCaseCardProps) {
    const { entry, reasons, reporterCount, severity, aiResults, notes } = entryCase;
    const headingId = `moderation-case-${entry.id}`;
    const dates = new Intl.DateTimeFormat(language, { dateStyle: 'medium', timeStyle: 'short' });
    const status = entry.moderationStatus === 'visible' ? null : t(`moderationStatus_${entry.moderationStatus}`);
    return (
        <article className="moderation-case" aria-labelledby={headingId}>
            <header className="moderation-case-header">
                <h2 id={headingId}>
                    {entry.title ?? t('moderationWriter', { username: entry.writer.username, date: formatCardDate(entry.date, language) })}
                </h2>
                {entry.title && (
                    <p>{t('moderationWriter', { username: entry.writer.username, date: formatCardDate(entry.date, language) })}</p>
                )}
                <ul className="moderation-tags">
                    <li className={`moderation-severity ${severity ?? 'unknown'}`}>
                        {severity ? t(`moderationSeverity_${severity}`) : t('moderationSeverityUnknown')}
                    </li>
                    <li>{pluralPhrase(t, 'moderationReporters', reporterCount, language)}</li>
                    <li>{t(`moderationVisibility_${entry.visibility}`)}</li>
                    {status && <li>{status}</li>}
                    {entry.writer.sharingBanned && <li>{t('moderationWriterBanned')}</li>}
                    {!entry.writer.sharingBanned && entry.writer.sharingSuspendedUntil && (
                        <li>{t('moderationWriterSuspended', { date: dates.format(new Date(entry.writer.sharingSuspendedUntil)) })}</li>
                    )}
                </ul>
                <p className="moderation-meta">{t('moderationFirstReported', { date: dates.format(new Date(entryCase.firstReportedAt)) })}</p>
            </header>
            <div className="moderation-entry privacy-text">
                <EntryContentRenderer content={entry.content} format={entry.format === 'markdown' ? 'markdown' : 'plain'} />
            </div>
            <div className="moderation-details">
                <section>
                    <h3>{t('moderationReasonsHeading')}</h3>
                    <ul>
                        {reasons.map(({ reason, count }) => (
                            <li key={reason}>{t('moderationReasonCount', { reason: t(REPORT_REASON_LABELS[reason]), count })}</li>
                        ))}
                    </ul>
                </section>
                <section>
                    <h3>{t('moderationAiHeading')}</h3>
                    <ul>
                        {/* Reports carry no identity here on purpose, so their place in the list keys them */}
                        {aiResults.map((result, index) => (
                            <li key={`${index}-${result.reason}`}>
                                <span className="moderation-ai-reason">{t(REPORT_REASON_LABELS[result.reason])}</span>
                                {result.subject === 'ai_chat' && ` · ${t('moderationAiResultAiChat')}`}
                                {' · '}
                                {aiLabel(result, t)}
                                {result.rationale && <span className="moderation-rationale">{result.rationale}</span>}
                            </li>
                        ))}
                    </ul>
                </section>
                {entryCase.aiChat && (
                    <ModerationAiChat aiChat={entryCase.aiChat} writer={entry.writer.username} language={language} t={t} />
                )}
                {notes.length > 0 && (
                    <section>
                        <h3>{t('moderationNotesHeading')}</h3>
                        <ul className="moderation-notes privacy-text">
                            {notes.map((note, index) => <li key={`${index}-${note}`}>{note}</li>)}
                        </ul>
                    </section>
                )}
            </div>
            <ModerationDecisionForm entryCase={entryCase} onDecide={onDecide} t={t} />
        </article>
    );
}

export default ModerationCaseCard;
