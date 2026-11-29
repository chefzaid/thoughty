import { useEffect, useId, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react';
import TagPicker from '../TagPicker/TagPicker';
import TypedDatePicker from '../TypedDatePicker/TypedDatePicker';
import VisibilityIcon from '../VisibilityIcon/VisibilityIcon';
import type { ArchiveStatusFilter, EntrySearchSort } from '../../types';
import type { TagMetadataMap } from '../../utils/tagMetadata';
import type { SemanticSearchResponse } from '../../services/api/aiService';
import type { EntrySearchMode, SemanticSearchStatus } from '../../hooks/useEntriesState';
import { MOOD_FILTER_OPTIONS, isMoodFilter, type MoodFilter } from '../../utils/entryMood';
import { tintedTextClass } from '../../utils/tintedText';
import type { LifeEra } from '../../services/api/lifeErasService';
import EraFilterSelect from './EraFilterSelect';
import type { Person } from '../../services/api/peopleService';
import PersonFilterSelect from './PersonFilterSelect';
import { useFeatureFlag } from '../FeatureFlags/featureFlags';

type VisibilityFilter = 'all' | 'public' | 'private' | 'selected';

interface FilterControlsProps {
    readonly search: string;
    readonly setSearch: Dispatch<SetStateAction<string>>;
    readonly searchMode: EntrySearchMode;
    readonly setSearchMode: (mode: EntrySearchMode) => void;
    readonly searchSort: EntrySearchSort;
    readonly setSearchSort: (sort: EntrySearchSort) => void;
    readonly semanticSearchStatus: SemanticSearchStatus;
    readonly semanticSearchResult: SemanticSearchResponse | null;
    readonly onSemanticSearch: () => Promise<void>;
    readonly filterTags: string[];
    readonly setFilterTags: Dispatch<SetStateAction<string[]>>;
    readonly filterDateObj: Date | null;
    readonly setFilterDateObj: Dispatch<SetStateAction<Date | null>>;
    readonly filterVisibility: VisibilityFilter;
    readonly setFilterVisibility: Dispatch<SetStateAction<VisibilityFilter>>;
    readonly filterFavorites: boolean;
    readonly setFilterFavorites: Dispatch<SetStateAction<boolean>>;
    readonly filterArchiveStatus: ArchiveStatusFilter;
    readonly setFilterArchiveStatus: Dispatch<SetStateAction<ArchiveStatusFilter>>;
    readonly filterMood: MoodFilter;
    readonly setFilterMood: Dispatch<SetStateAction<MoodFilter>>;
    readonly filterEraId: number | null;
    readonly setFilterEraId: Dispatch<SetStateAction<number | null>>;
    /** The writer's life eras, offered as a filter when there are any. */
    readonly eras?: readonly LifeEra[];
    /** Opens the screen where life eras are managed. */
    readonly onManageEras?: () => void;
    readonly filterPersonId: number | null;
    readonly setFilterPersonId: Dispatch<SetStateAction<number | null>>;
    /** The people the writer mentions, offered as a filter when there are any. */
    readonly people?: readonly Person[];
    /** Opens the People page. */
    readonly onManagePeople?: () => void;
    readonly allTags: string[];
    readonly tagMetadata?: TagMetadataMap;
    readonly theme?: 'light' | 'dark';
    readonly t: (key: string, params?: Record<string, string | number>) => string;
    readonly onOpenHighlights: () => void;
    readonly actions?: ReactNode;
    /** False while the diary shown has AI off, so meaning search is not offered. */
    readonly aiAllowed?: boolean;
    /** Whether meaning search reads all diaries and leaves those with AI off out, which its count then says. */
    readonly aiOffLeftOut?: boolean;
}

function FilterControls({
    search,
    setSearch,
    searchMode,
    setSearchMode,
    searchSort,
    setSearchSort,
    semanticSearchStatus,
    semanticSearchResult,
    onSemanticSearch,
    filterTags,
    setFilterTags,
    filterDateObj,
    setFilterDateObj,
    filterVisibility,
    setFilterVisibility,
    filterFavorites,
    setFilterFavorites,
    filterArchiveStatus,
    setFilterArchiveStatus,
    filterMood,
    setFilterMood,
    filterEraId,
    setFilterEraId,
    eras = [],
    onManageEras,
    filterPersonId,
    setFilterPersonId,
    people = [],
    onManagePeople,
    allTags,
    tagMetadata,
    theme,
    t,
    onOpenHighlights,
    actions,
    aiAllowed = true,
    aiOffLeftOut = false,
}: FilterControlsProps) {
    const isLight = theme === 'light';
    // Meaning search is AI: while AI is switched off, or the diary shown has AI off, only word search is offered,
    // and a meaning search goes back to it
    const aiOn = useFeatureFlag('ai') && aiAllowed;
    useEffect(() => {
        if (!aiOn && searchMode === 'semantic') setSearchMode('keyword');
    }, [aiOn, searchMode, setSearchMode]);
    const searchHelpId = useId();
    const [searchFocused, setSearchFocused] = useState(false);
    const hasKeywordSearch = searchMode === 'keyword' && search.trim() !== '';
    const inputClass = `border rounded-lg px-3 h-10 text-sm focus:ring-1 focus:ring-blue-500 outline-none ${theme === 'light'
        ? 'bg-gray-50 border-gray-300 text-gray-900'
        : 'bg-gray-900 border-gray-700 text-gray-100'
        }`;

    const containerClass = `journal-filter-controls flex flex-col gap-3 mb-8 p-4 rounded-lg border overflow-visible ${theme === 'light'
        ? 'bg-white/50 border-gray-200'
        : 'bg-gray-800/50 border-gray-700/50'
        }`;

    const handleReset = (): void => {
        setSearch('');
        setSearchMode('keyword');
        setSearchSort('relevance');
        setFilterTags([]);
        setFilterDateObj(null);
        setFilterVisibility('all');
        setFilterFavorites(false);
        setFilterArchiveStatus('active');
        setFilterMood('');
        setFilterEraId(null);
        setFilterPersonId(null);
    };

    const cycleVisibility = (): void => {
        const order: VisibilityFilter[] = ['all', 'public', 'private', 'selected'];
        const currentIndex = order.indexOf(filterVisibility);
        const nextIndex = (currentIndex + 1) % order.length;
        setFilterVisibility(order[nextIndex] ?? 'all');
    };

    const getVisibilityButtonStyle = (): string => {
        if (filterVisibility === 'public') {
            return `bg-green-500/10 border-green-500/50 ${tintedTextClass('green', theme)} hover:bg-green-500/20`;
        }
        if (filterVisibility === 'private') {
            return `bg-gray-500/10 border-gray-500/50 ${tintedTextClass('gray', theme)} hover:bg-gray-500/20`;
        }
        if (filterVisibility === 'selected') {
            return `bg-sky-500/10 border-sky-500/50 ${tintedTextClass('sky', theme)} hover:bg-sky-500/20`;
        }

        if (isLight) {
            return 'bg-gray-50 border-gray-300 text-gray-600 hover:bg-gray-100';
        }

        return 'bg-gray-900 border-gray-700 text-gray-400 hover:bg-gray-800';
    };

    const getFavoriteButtonClass = (): string => {
        if (filterFavorites) {
            return `bg-yellow-500/10 border-yellow-500/50 ${tintedTextClass('yellow', theme)} hover:bg-yellow-500/20`;
        }

        if (isLight) {
            return 'bg-gray-50 border-gray-300 text-gray-600 hover:bg-gray-100';
        }

        return 'bg-gray-900 border-gray-700 text-gray-400 hover:bg-gray-800';
    };

    const cycleArchiveStatus = (): void => {
        const order: ArchiveStatusFilter[] = ['active', 'archived', 'all'];
        const currentIndex = order.indexOf(filterArchiveStatus);
        const nextIndex = (currentIndex + 1) % order.length;
        setFilterArchiveStatus(order[nextIndex] ?? 'active');
    };

    const getArchiveButtonClass = (): string => {
        if (filterArchiveStatus === 'archived') {
            return `bg-sky-500/10 border-sky-500/50 ${tintedTextClass('sky', theme)} hover:bg-sky-500/20`;
        }
        if (filterArchiveStatus === 'active') {
            return `bg-emerald-500/10 border-emerald-500/50 ${tintedTextClass('emerald', theme)} hover:bg-emerald-500/20`;
        }

        if (isLight) {
            return 'bg-gray-50 border-gray-300 text-gray-600 hover:bg-gray-100';
        }

        return 'bg-gray-900 border-gray-700 text-gray-400 hover:bg-gray-800';
    };

    const getArchiveLabel = (): string => {
        if (filterArchiveStatus === 'active') {
            return t('activeEntries');
        }
        if (filterArchiveStatus === 'archived') {
            return t('archived');
        }
        return t('allEntries');
    };

    const getArchiveIcon = () => {
        if (filterArchiveStatus === 'archived') {
            return (
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 8h14M5 8l1 11h12l1-11M9 12h6" />
                </svg>
            );
        }

        return (
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 8h14M5 8l1 11h12l1-11M9 12h6m-3-3v6" />
            </svg>
        );
    };

    const getVisibilityIcon = () => {
        if (filterVisibility !== 'all') {
            return <VisibilityIcon visibility={filterVisibility} className="h-4 w-4" />;
        }
        return (
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
        );
    };

    const inactiveSearchClass = isLight ? 'bg-gray-50 text-gray-700' : 'bg-gray-900 text-gray-300';
    return (
        <div className={containerClass}>
            <div className="flex flex-wrap items-center gap-3">
                {aiOn && (
                    <fieldset
                        className={`semantic-search-control flex h-10 shrink-0 overflow-hidden rounded-md border ${isLight ? 'border-gray-300' : 'border-gray-700'}`}

                        aria-label={t('searchMode')}
                    >
                        {(['keyword', 'semantic'] as const).map((mode) => (
                            <button
                                key={mode}
                                type="button"
                                className={`h-full px-3 text-sm font-medium ${searchMode === mode
                                    ? 'bg-blue-600 text-white'
                                    : inactiveSearchClass
                                    }`}
                                aria-pressed={searchMode === mode}
                                onClick={() => setSearchMode(mode)}
                            >
                                {t(mode === 'keyword' ? 'keywordSearchMode' : 'semanticSearchMode')}
                            </button>
                        ))}
                    </fieldset>
                )}
                <input
                    type="text"
                    placeholder={t(searchMode === 'keyword' ? 'searchPlaceholder' : 'semanticSearchPlaceholder')}
                    aria-label={t('searchEntriesLabel')}
                    aria-describedby={searchMode === 'keyword' ? searchHelpId : undefined}
                    className={`semantic-search-control ${inputClass} min-w-0 flex-1 basis-64`}
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    onFocus={() => setSearchFocused(true)}
                    onBlur={() => setSearchFocused(false)}
                    onKeyDown={(event) => {
                        if (searchMode === 'semantic' && event.key === 'Enter') {
                            event.preventDefault();
                            void onSemanticSearch();
                        }
                    }}
                />
                {searchMode === 'semantic' && (
                    <button
                        type="button"
                        className="semantic-search-control grid h-10 w-10 shrink-0 place-items-center rounded-md border border-blue-500 bg-blue-600 text-white disabled:cursor-not-allowed disabled:opacity-50"
                        title={t('runSemanticSearch')}
                        aria-label={t('runSemanticSearch')}
                        disabled={semanticSearchStatus === 'loading' || search.trim().length < 2}
                        onClick={() => void onSemanticSearch()}
                    >
                        <span
                            className={`codicon ${semanticSearchStatus === 'loading' ? 'codicon-loading codicon-modifier-spin' : 'codicon-search'}`}
                            aria-hidden="true"
                        />
                    </button>
                )}
                <div className="relative z-30 min-w-[12rem] flex-1 basis-52">
                    <TagPicker
                        availableTags={allTags}
                        selectedTags={filterTags}
                        tagMetadata={tagMetadata}
                        onChange={(newTags) => setFilterTags(newTags)}
                        placeholder={t('filterTagsPlaceholder')}
                        t={t}
                        singleSelect={false}
                        allowNew={false}
                        theme={theme}
                    />
                </div>
            </div>
            {searchMode === 'keyword' && (searchFocused || hasKeywordSearch ? (
                <div className="journal-search-options flex flex-wrap items-center justify-between gap-2">
                    <p id={searchHelpId} className={`min-w-0 flex-1 basis-72 text-xs ${isLight ? 'text-gray-600' : 'text-gray-400'}`}>
                        {t('searchHelp')}
                    </p>
                    {hasKeywordSearch && (
                        <fieldset
                            className={`flex h-8 shrink-0 overflow-hidden rounded-md border text-xs ${isLight ? 'border-gray-300' : 'border-gray-700'}`}
                            aria-label={t('searchSort')}
                        >
                            {(['relevance', 'date'] as const).map((sort) => (
                                <button
                                    key={sort}
                                    type="button"
                                    className={`h-full px-3 font-medium ${searchSort === sort ? 'bg-blue-600 text-white' : inactiveSearchClass}`}
                                    aria-pressed={searchSort === sort}
                                    onClick={() => setSearchSort(sort)}
                                >
                                    {t(sort === 'relevance' ? 'searchSortRelevance' : 'searchSortDate')}
                                </button>
                            ))}
                        </fieldset>
                    )}
                </div>
            ) : (
                <p id={searchHelpId} className="sr-only">{t('searchHelp')}</p>
            ))}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                    <div className="relative z-20 w-[9.5rem] sm:w-[10.5rem]">
                        <TypedDatePicker
                            selected={filterDateObj}
                            onChange={(date: Date | null) => setFilterDateObj(date)}
                            className={`w-full border rounded-lg px-3 h-10 text-sm focus:ring-1 focus:ring-blue-500 outline-none ${theme === 'light'
                                ? 'bg-gray-50 border-gray-300 text-gray-900'
                                : 'bg-gray-900 border-gray-700 text-gray-100'
                                }`}
                            dateFormat="yyyy-MM-dd"
                            placeholderText={t('filterDatePlaceholder')}
                            popperPlacement="bottom-start"
                            portalId="datepicker-portal"
                            isClearable
                        />
                    </div>
                    <button type="button"
                        onClick={cycleVisibility}
                        className={`flex h-10 items-center gap-2 px-3 rounded-lg border transition-all text-sm font-medium ${getVisibilityButtonStyle()}`}
                        title={t('visibilityFilter')}
                        aria-label={t('visibilityFilter')}
                    >
                        {getVisibilityIcon()}
                        <span>{t(filterVisibility === 'all' ? 'allEntries' : filterVisibility)}</span>
                    </button>
                    <button type="button"
                        onClick={cycleArchiveStatus}
                        className={`flex h-10 shrink-0 items-center gap-2 px-3 rounded-lg border transition-all text-sm font-medium ${getArchiveButtonClass()}`}
                        title={t('filterArchived')}
                        aria-label={t('filterArchived')}
                    >
                        {getArchiveIcon()}
                        <span>{getArchiveLabel()}</span>
                    </button>
                    <button type="button"
                        onClick={() => setFilterFavorites(!filterFavorites)}
                        className={`flex h-10 shrink-0 items-center gap-2 px-3 rounded-lg border transition-all text-sm font-medium ${getFavoriteButtonClass()}`}
                        title={t('filterFavorites')}
                    >
                        <svg className="h-4 w-4" viewBox="0 0 24 24" fill={filterFavorites ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2">
                            <path d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
                        </svg>
                        <span>{t('favorites')}</span>
                    </button>
                    <select
                        value={filterMood}
                        onChange={(event) => {
                            const value = event.target.value;
                            setFilterMood(isMoodFilter(value) ? value : '');
                        }}
                        className={`h-10 shrink-0 rounded-lg border px-3 text-sm font-medium outline-none focus:ring-1 focus:ring-blue-500 ${filterMood
                            ? `bg-blue-500/10 border-blue-500/50 ${tintedTextClass('blue', theme)}`
                            : isLight ? 'bg-gray-50 border-gray-300 text-gray-700' : 'bg-gray-900 border-gray-700 text-gray-300'
                            }`}
                        aria-label={t('moodFilterLabel')}
                        title={t('moodFilterLabel')}
                    >
                        {MOOD_FILTER_OPTIONS.map((option) => (
                            <option key={option.value} value={option.value}>{t(option.labelKey)}</option>
                        ))}
                    </select>
                    <EraFilterSelect
                        eras={eras}
                        value={filterEraId}
                        onChange={(eraId) => setFilterEraId(eraId)}
                        onManageEras={onManageEras}
                        theme={theme}
                        t={t}
                    />
                    <PersonFilterSelect
                        people={people}
                        value={filterPersonId}
                        onChange={(personId) => setFilterPersonId(personId)}
                        onManagePeople={onManagePeople}
                        theme={theme}
                        t={t}
                    />
                    <button type="button"
                        onClick={handleReset}
                        className={`inline-flex h-10 shrink-0 items-center gap-2 px-4 bg-red-500/10 hover:bg-red-500/20 ${tintedTextClass('red', theme)} border border-red-500/50 rounded-lg transition-all text-sm font-medium`}
                        title={t('resetFilters')}
                    >
                        <span className="codicon codicon-discard" aria-hidden="true" />
                        {t('resetFilters')}
                    </button>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <button type="button"
                        onClick={onOpenHighlights}
                        className={`flex h-10 shrink-0 items-center gap-2 px-4 bg-amber-500/10 hover:bg-amber-500/20 ${tintedTextClass('amber', theme)} border border-amber-500/50 rounded-lg transition-all text-sm font-medium`}
                        title={t('seeHighlights')}
                    >
                        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M12 3l1.5 5.5L19 10l-5.5 1.5L12 17l-1.5-5.5L5 10l5.5-1.5L12 3z" />
                        </svg>
                        {t('highlights')}
                    </button>
                    {actions}
                </div>
            </div>
            {searchMode === 'semantic' && (
                <div className="semantic-search-control basis-full text-sm" aria-live="polite">
                    {semanticSearchStatus === 'loading' && <p>{t('searchingSemantic')}</p>}
                    {semanticSearchStatus === 'error' && (
                        <p className={isLight ? 'text-red-700' : 'text-red-300'} role="alert">
                            {t('semanticSearchError')}
                        </p>
                    )}
                    {semanticSearchStatus === 'complete' && semanticSearchResult && (
                        <p className={isLight ? 'text-gray-700' : 'text-gray-300'}>
                            {t('semanticSearchCount', {
                                matches: semanticSearchResult.matches.length,
                                analyzed: semanticSearchResult.analyzedEntries,
                            })}
                            {semanticSearchResult.truncated ? ` ${t('semanticSearchLimited')}` : ''}
                            {aiOffLeftOut ? ` ${t('diaryAiOffLeftOut')}` : ''}
                        </p>
                    )}
                </div>
            )}
        </div>
    );
}

export default FilterControls;
