import { useId } from 'react';
import './StatsWriters.css';
import '../SharedDiaries/SharedDiaries.css';
import type { components } from '../../generated/openapi';
import type { TranslationFunction } from '../../types';
import type { Language } from '../../utils/translations';
import { FeedAvatar } from '../FeedPage/FeedAuthor';
import { useQuietMode } from '../QuietMode/quietMode';

type StatsWriter = components['schemas']['StatsWriterDto'];

interface StatsWritersProps {
    readonly writers: readonly StatsWriter[];
    /** The shared diary picked. */
    readonly diaryName: string;
    readonly themeClass: 'light' | 'dark';
    readonly language: Language;
    readonly t: TranslationFunction;
}

/**
 * A shared diary's writers, when one is picked in Stats (ADR 0026): who wrote how many of its entries the reader may
 * read, and how many words, most entries first. The page above counts the diary whole; the note says that the
 * reader's streak, goals, personal records and AI analyses stay their own. Quiet mode keeps the writers without counts.
 */
function StatsWriters({ writers, diaryName, themeClass, language, t }: StatsWritersProps) {
    const quiet = useQuietMode();
    const headingId = `${useId()}-heading`;
    const format = new Intl.NumberFormat(language);
    const nameOf = (writer: StatsWriter) => {
        const username = writer.username ?? t('sharedDiaryFormerMember');
        if (writer.you) return t('sharedDiaryYou', { username });
        return writer.formerMember ? t('sharedDiaryWrittenByFormer', { username }) : username;
    };

    return (
        <section className={`chart-card stats-writers-card ${themeClass}`} aria-labelledby={headingId}>
            <div className="chart-header tone-mood-header">
                <div>
                    <h2 id={headingId}>{t('sharedDiaryStatsWriters', { name: diaryName })}</h2>
                    <p className="tone-mood-description">{t('sharedDiaryStatsNote', { name: diaryName })}</p>
                </div>
            </div>
            <table className="stats-writers-table">
                <thead>
                    <tr>
                        <th scope="col">{t('sharedDiaryStatsWriter')}</th>
                        {!quiet && <th scope="col">{t('sharedDiaryStatsEntries')}</th>}
                        {!quiet && <th scope="col">{t('sharedDiaryStatsWords')}</th>}
                    </tr>
                </thead>
                <tbody>
                    {writers.map((writer) => (
                        <tr key={`${writer.formerMember ? 'former' : 'member'}-${writer.id ?? 'gone'}`}>
                            <th scope="row">
                                <span className="stats-writer">
                                    <FeedAvatar element="span" author={{ username: writer.username ?? '?', avatarUrl: writer.avatarUrl }} />
                                    {nameOf(writer)}
                                </span>
                            </th>
                            {!quiet && <td>{format.format(writer.entries)}</td>}
                            {!quiet && <td>{format.format(writer.words)}</td>}
                        </tr>
                    ))}
                </tbody>
            </table>
        </section>
    );
}

export default StatsWriters;
