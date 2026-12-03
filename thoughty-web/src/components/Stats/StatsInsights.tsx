import type { components } from '../../generated/openapi';
import { ALL_DIARIES_AI_ON, type DiaryAiScope } from '../../utils/diaryAi';
import FeatureOffNote from '../FeatureFlags/FeatureOffNote';
import './StatsInsights.css';

type StatsData = components['schemas']['StatsResponseDto'];
type ToneMoodAnalysis = NonNullable<StatsData['toneMoodAnalysis']>;
type SubjectAnalysis = NonNullable<StatsData['subjectAnalysis']>;

interface StatsInsightsProps {
    readonly themeClass: 'light' | 'dark';
    readonly toneMoodAnalysis?: ToneMoodAnalysis | null;
    readonly subjectAnalysis?: SubjectAnalysis | null;
    /** Whether the diary shown has AI off (nothing is read), or all diaries are and those with AI off are left out. */
    readonly diaryAi?: DiaryAiScope;
    readonly t: (key: string, params?: Record<string, string | number>) => string;
}


/** Under a reading's description: that the diaries with AI off were left out of what it read. */
function LeftOutNote({ shown, t }: Readonly<{ shown: boolean; t: StatsInsightsProps['t'] }>) {
    return shown ? <p className="tone-mood-description">{t('diaryAiOffLeftOut')}</p> : null;
}

/**
 * An AI theme or mood as a label: separators read as spaces, and only its first letter capitalized, the
 * sentence case English, French and Spanish all write such a label in ("Planes de viaje", not "Planes De Viaje").
 */
function formatInsightLabel(label: string): string {
    const words = label.replaceAll(/[_-]+/g, ' ').split(' ').filter(Boolean).join(' ');
    return words.charAt(0).toLocaleUpperCase() + words.slice(1);
}

function InsightBreakdown({
    breakdown,
    analyzedEntries,
    variant,
}: Readonly<{
    breakdown: Record<string, number>;
    analyzedEntries: number;
    variant: 'mood' | 'tone' | 'subject';
}>) {
    const entries = Object.entries(breakdown).sort(([, left], [, right]) => right - left);
    const denominator = Math.max(1, analyzedEntries);

    return (
        <ul className={variant === 'subject' ? 'tone-mood-list subject-insights-list' : 'tone-mood-list'}>
            {entries.map(([label, count]) => {
                const width = Math.max(8, Math.min(100, Math.round((count / denominator) * 100)));

                return (
                    <li key={label} className="tone-mood-list-item">
                        <div className="tone-mood-list-labels">
                            <span>{formatInsightLabel(label)}</span>
                            <span>{count}</span>
                        </div>
                        <div className="tone-mood-bar-track" aria-hidden="true">
                            <span className={`tone-mood-bar-fill ${variant}`} style={{ width: `${width}%` }} />
                        </div>
                    </li>
                );
            })}
        </ul>
    );
}

/** Where a reading would be: that the diary shown has AI off, or that there is nothing to read yet. */
function InsightUnavailable({ message, themeClass, diaryAi, t }: Readonly<{
    message: string;
    themeClass: 'light' | 'dark';
    diaryAi: DiaryAiScope;
    t: StatsInsightsProps['t'];
}>) {
    return diaryAi.aiOff
        ? <FeatureOffNote message={diaryAi.notice} theme={themeClass} t={t} />
        : <p className="tone-mood-unavailable">{t(message)}</p>;
}

function ToneMoodCard({
    analysis: readAnalysis,
    themeClass,
    diaryAi,
    t,
}: Readonly<{
    analysis?: ToneMoodAnalysis | null;
    themeClass: 'light' | 'dark';
    diaryAi: DiaryAiScope;
    t: StatsInsightsProps['t'];
}>) {
    const analysis = diaryAi.aiOff ? null : readAnalysis;
    return (
        <section className={`chart-card tone-mood-card ${themeClass}`} aria-labelledby="tone-mood-heading">
            <div className="chart-header tone-mood-header">
                <div>
                    <h2 id="tone-mood-heading">{t('toneMoodInsights')}</h2>
                    <p className="tone-mood-description">{t('toneMoodInsightsDescription')}</p>
                    <LeftOutNote shown={Boolean(analysis) && diaryAi.aiOffLeftOut} t={t} />
                </div>
                {analysis && (
                    <div className={`tone-mood-sample ${themeClass}`}>
                        <span>{t('analyzedEntries')}</span>
                        <strong>{analysis.analyzedEntries}</strong>
                    </div>
                )}
            </div>

            {analysis ? (
                <>
                    <div className="tone-mood-highlights">
                        <div className={`tone-mood-highlight ${themeClass}`}>
                            <span className="tone-mood-highlight-label">{t('dominantMood')}</span>
                            <strong>{formatInsightLabel(analysis.dominantMood)}</strong>
                        </div>
                        <div className={`tone-mood-highlight ${themeClass}`}>
                            <span className="tone-mood-highlight-label">{t('dominantTone')}</span>
                            <strong>{formatInsightLabel(analysis.dominantTone)}</strong>
                        </div>
                    </div>
                    <p className="tone-mood-summary">{analysis.summary}</p>
                    <div className="tone-mood-breakdowns">
                        <div className="tone-mood-breakdown">
                            <h3>{t('moodMix')}</h3>
                            <InsightBreakdown
                                breakdown={analysis.moodBreakdown}
                                analyzedEntries={analysis.analyzedEntries}
                                variant="mood"
                            />
                        </div>
                        <div className="tone-mood-breakdown">
                            <h3>{t('toneMix')}</h3>
                            <InsightBreakdown
                                breakdown={analysis.toneBreakdown}
                                analyzedEntries={analysis.analyzedEntries}
                                variant="tone"
                            />
                        </div>
                    </div>
                </>
            ) : (
                <InsightUnavailable message="toneMoodUnavailable" themeClass={themeClass} diaryAi={diaryAi} t={t} />
            )}
        </section>
    );
}

function SubjectCard({
    analysis: readAnalysis,
    themeClass,
    diaryAi,
    t,
}: Readonly<{
    analysis?: SubjectAnalysis | null;
    themeClass: 'light' | 'dark';
    diaryAi: DiaryAiScope;
    t: StatsInsightsProps['t'];
}>) {
    const analysis = diaryAi.aiOff ? null : readAnalysis;
    return (
        <section className={`chart-card subject-insights-card ${themeClass}`} aria-labelledby="subject-insights-heading">
            <div className="chart-header tone-mood-header">
                <div>
                    <h2 id="subject-insights-heading">{t('subjectsDiscussed')}</h2>
                    <p className="tone-mood-description">{t('subjectsDiscussedDescription')}</p>
                    <LeftOutNote shown={Boolean(analysis) && diaryAi.aiOffLeftOut} t={t} />
                </div>
                {analysis && (
                    <div className={`tone-mood-sample subject-insights-sample ${themeClass}`}>
                        <span>{t('analyzedEntries')}</span>
                        <strong>{analysis.analyzedEntries}</strong>
                    </div>
                )}
            </div>

            {analysis ? (
                <>
                    {analysis.summary && <p className="tone-mood-summary">{analysis.summary}</p>}
                    <InsightBreakdown
                        breakdown={analysis.subjectBreakdown}
                        analyzedEntries={analysis.analyzedEntries}
                        variant="subject"
                    />
                </>
            ) : (
                <InsightUnavailable message="subjectsDiscussedUnavailable" themeClass={themeClass} diaryAi={diaryAi} t={t} />
            )}
        </section>
    );
}

export default function StatsInsights({
    themeClass,
    toneMoodAnalysis,
    subjectAnalysis,
    diaryAi = ALL_DIARIES_AI_ON,
    t,
}: Readonly<StatsInsightsProps>) {
    return (
        <>
            <ToneMoodCard analysis={toneMoodAnalysis} themeClass={themeClass} diaryAi={diaryAi} t={t} />
            <SubjectCard analysis={subjectAnalysis} themeClass={themeClass} diaryAi={diaryAi} t={t} />
        </>
    );
}
